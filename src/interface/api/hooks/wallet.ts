'use client'

/**
 * Wallet API Hooks
 *
 * React Query hooks for wallet and credit operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  WalletDTO,
  CreditAmountDTO,
  CreditReservationDTO,
  VerificationEligibilityDTO,
  TransactionDTO,
  TransactionSummaryDTO,
} from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific, not duplicating domain)
// ============================================================================

export interface FundWalletRequest {
  amount: number
  paymentMethod: 'card' | 'bank_transfer'
  callbackUrl?: string
}

export interface FundWalletResponse {
  authorizationUrl: string
  reference: string
  accessCode: string
}

export interface TransactionFilters {
  type?: string
  status?: string
  dateFrom?: string
  dateTo?: string
}

export interface TransactionListResponse {
  items: TransactionSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const walletKeys = {
  all: () => ['wallet'] as const,
  detail: () => ['wallet', 'detail'] as const,
  balance: () => ['wallet', 'balance'] as const,
  transactions: {
    all: () => ['wallet', 'transactions'] as const,
    list: (filters?: TransactionFilters) =>
      ['wallet', 'transactions', 'list', filters] as const,
    detail: (id: string) => ['wallet', 'transactions', 'detail', id] as const,
  },
  reservations: {
    all: () => ['wallet', 'reservations'] as const,
    list: () => ['wallet', 'reservations', 'list'] as const,
  },
  eligibility: () => ['wallet', 'eligibility'] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })

  const data = await response.json()

  if (!data.success) {
    throw new Error(data.error?.message || data.error || 'An error occurred')
  }

  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch wallet details
 */
export function useWallet() {
  return useQuery({
    queryKey: walletKeys.detail(),
    queryFn: () => fetchApi<WalletDTO>('/api/v2/wallet'),
  })
}

/**
 * Fetch lightweight wallet balance
 */
export function useWalletBalance() {
  return useQuery({
    queryKey: walletKeys.balance(),
    queryFn: () =>
      fetchApi<{
        available: CreditAmountDTO
        reserved: CreditAmountDTO
        total: CreditAmountDTO
      }>('/api/v2/wallet/balance'),
    refetchInterval: 60000, // Refresh every minute
  })
}

/**
 * Fetch transaction history
 */
export function useTransactions(
  filters?: TransactionFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.type) params.set('type', filters.type)
  if (filters?.status) params.set('status', filters.status)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: walletKeys.transactions.list(filters),
    queryFn: () =>
      fetchApi<TransactionListResponse>(
        `/api/v2/transactions?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single transaction
 */
export function useTransaction(transactionId: string) {
  return useQuery({
    queryKey: walletKeys.transactions.detail(transactionId),
    queryFn: () => fetchApi<TransactionDTO>(`/api/v2/transactions/${transactionId}`),
    enabled: !!transactionId,
  })
}

/**
 * Fetch credit reservations
 */
export function useReservations() {
  return useQuery({
    queryKey: walletKeys.reservations.list(),
    queryFn: () =>
      fetchApi<{ items: CreditReservationDTO[] }>('/api/v2/wallet/reservations'),
  })
}

/**
 * Check verification eligibility (has enough credits)
 */
export function useVerificationEligibility() {
  return useQuery({
    queryKey: walletKeys.eligibility(),
    queryFn: () => fetchApi<VerificationEligibilityDTO>('/api/v2/wallet/eligibility'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create wallet (if doesn't exist)
 */
export function useCreateWallet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchApi<WalletDTO>('/api/v2/wallet', {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all() })
    },
  })
}

/**
 * Initialize wallet funding (returns Paystack payment URL)
 */
export function useFundWallet() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: FundWalletRequest) =>
      fetchApi<FundWalletResponse>('/api/v2/wallet/fund', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      // Don't invalidate immediately - wait for webhook
      queryClient.invalidateQueries({ queryKey: walletKeys.all() })
    },
  })
}

/**
 * Create a credit reservation
 */
export function useCreateReservation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { amount: number; purpose: string; expiresIn?: number }) =>
      fetchApi<CreditReservationDTO>('/api/v2/wallet/reservations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all() })
    },
  })
}

/**
 * Complete a reservation (convert to actual debit)
 */
export function useCompleteReservation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reservationId: string) =>
      fetchApi<TransactionDTO>(
        `/api/v2/wallet/reservations/${reservationId}/complete`,
        { method: 'POST' }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all() })
    },
  })
}

/**
 * Cancel a reservation (release reserved credits)
 */
export function useCancelReservation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reservationId: string) =>
      fetchApi<void>(`/api/v2/wallet/reservations/${reservationId}/cancel`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all() })
    },
  })
}
