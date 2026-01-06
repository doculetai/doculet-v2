'use client'

/**
 * Payment React Query Hooks
 *
 * Hooks for payment operations including payment initialization,
 * verification, history, and credit packages.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  PaymentDTO,
  PaymentSummaryDTO,
  CreditPackageDTO,
  PaymentInitializationDTO,
} from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export type PaymentStatusType = 'pending' | 'success' | 'failed' | 'refunded' | 'expired'
export type PaymentMethodType = 'card' | 'bank_transfer' | 'ussd' | 'qr' | 'mobile_money' | 'bank'

export interface PaymentListResponse {
  items: PaymentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface InitializePaymentRequest {
  amountKobo: number
  email: string
  description: string
  callbackUrl?: string
  metadata?: Record<string, unknown>
  paymentMethod?: PaymentMethodType
}

export interface VerifyPaymentResponse {
  verified: boolean
  status: 'success' | 'failed' | 'pending'
  reference: string
  providerReference?: string
}

export interface PaymentFilters {
  status?: PaymentStatusType
  email?: string
  sortBy?: 'initiatedAt' | 'completedAt' | 'amount' | 'status'
  sortOrder?: 'asc' | 'desc'
}

// ============================================================================
// Query Keys
// ============================================================================

export const paymentKeys = {
  all: () => ['payments'] as const,
  list: (filters?: PaymentFilters, page?: number, limit?: number) =>
    ['payments', 'list', filters, page, limit] as const,
  detail: (reference: string) => ['payments', 'detail', reference] as const,
  packages: () => ['payments', 'packages'] as const,
} as const

// ============================================================================
// Fetch Helper
// ============================================================================

async function fetchApi<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'Request failed' }))
    throw new Error(error.message || `HTTP ${response.status}`)
  }

  const data = await response.json()
  return data.data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch available credit packages (subscription plans)
 */
export function useCreditPackages() {
  return useQuery({
    queryKey: paymentKeys.packages(),
    queryFn: () => fetchApi<CreditPackageDTO[]>('/api/v2/credits/packages'),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Fetch user's payment history
 */
export function usePayments(
  filters?: PaymentFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.email) params.set('email', filters.email)
  if (filters?.sortBy) params.set('sortBy', filters.sortBy)
  if (filters?.sortOrder) params.set('sortOrder', filters.sortOrder)

  return useQuery({
    queryKey: paymentKeys.list(filters, page, limit),
    queryFn: () =>
      fetchApi<PaymentListResponse>(`/api/v2/payments?${params.toString()}`),
  })
}

/**
 * Fetch a single payment by reference
 */
export function usePayment(reference: string) {
  return useQuery({
    queryKey: paymentKeys.detail(reference),
    queryFn: () => fetchApi<PaymentDTO>(`/api/v2/payments/${reference}`),
    enabled: !!reference,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Initialize a new payment
 */
export function useInitializePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: InitializePaymentRequest) =>
      fetchApi<PaymentInitializationDTO>('/api/v2/payments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
    },
  })
}

/**
 * Verify a payment
 */
export function useVerifyPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (reference: string) =>
      fetchApi<VerifyPaymentResponse>(`/api/v2/payments/${reference}/verify`, {
        method: 'POST',
      }),
    onSuccess: (_, reference) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(reference) })
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
      // Also invalidate wallet balance since payment might have funded it
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}

/**
 * Refund a payment
 */
export function useRefundPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { reference: string; reason: string; amountKobo?: number }) =>
      fetchApi<{ refundReference: string; amountKobo: number; status: 'refunded' }>(
        `/api/v2/payments/${data.reference}/refund`,
        {
          method: 'POST',
          body: JSON.stringify({
            reason: data.reason,
            amountKobo: data.amountKobo,
          }),
        }
      ),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(variables.reference) })
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
      // Also invalidate wallet balance since refund might affect it
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}
