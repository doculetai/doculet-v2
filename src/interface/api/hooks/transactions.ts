'use client'

/**
 * Transaction API Hooks
 *
 * Additional React Query hooks for transaction operations beyond basic list/detail.
 * Note: Basic useTransactions and useTransaction are in ./wallet.ts
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { walletKeys } from './wallet'

// Import types from application layer DTOs
import type {
  TransactionDTO,
  TransactionSummaryDTO,
  TransactionStatsDTO,
} from '@/application/payment/dto/transaction-dto'

// ============================================================================
// Query Keys
// ============================================================================

export const transactionKeys = {
  all: () => ['transactions'] as const,
  pending: () => [...transactionKeys.all(), 'pending'] as const,
  recent: (limit?: number) => [...transactionKeys.all(), 'recent', limit] as const,
  byReference: (reference: string) => [...transactionKeys.all(), 'reference', reference] as const,
  statistics: (startDate?: string, endDate?: string) => [...transactionKeys.all(), 'statistics', startDate, endDate] as const,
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
 * Get pending transactions for current user
 */
export function usePendingTransactions() {
  return useQuery({
    queryKey: transactionKeys.pending(),
    queryFn: () => fetchApi<{ transactions: TransactionSummaryDTO[] }>('/api/v2/transactions/pending'),
    staleTime: 10 * 1000, // 10 seconds - refresh frequently for pending items
  })
}

/**
 * Get recent transactions for current user
 */
export function useRecentTransactions(limit: number = 10) {
  return useQuery({
    queryKey: transactionKeys.recent(limit),
    queryFn: () => fetchApi<{ transactions: TransactionSummaryDTO[] }>(`/api/v2/transactions/recent?limit=${limit}`),
    staleTime: 30 * 1000,
  })
}

/**
 * Get transaction by reference
 */
export function useTransactionByReference(reference: string) {
  return useQuery({
    queryKey: transactionKeys.byReference(reference),
    queryFn: () => fetchApi<TransactionDTO>(`/api/v2/transactions/by-reference/${reference}`),
    enabled: !!reference,
    staleTime: 30 * 1000,
  })
}

/**
 * Get transaction statistics
 */
export function useTransactionStatistics(startDate?: string, endDate?: string) {
  const params = new URLSearchParams()
  if (startDate) params.set('startDate', startDate)
  if (endDate) params.set('endDate', endDate)
  const queryString = params.toString()

  return useQuery({
    queryKey: transactionKeys.statistics(startDate, endDate),
    queryFn: () => fetchApi<TransactionStatsDTO>(`/api/v2/transactions/statistics${queryString ? `?${queryString}` : ''}`),
    staleTime: 60 * 1000, // 1 minute
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Complete a pending transaction (admin only)
 */
export function useCompleteTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (transactionId: string) =>
      fetchApi<{ message: string }>(`/api/v2/transactions/${transactionId}/complete`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.transactions.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.balance() })
    },
    onError: (error) => {
      console.error('Complete transaction failed:', error)
    },
  })
}

/**
 * Cancel a pending transaction (admin only)
 */
export function useCancelTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ transactionId, reason }: { transactionId: string; reason?: string }) =>
      fetchApi<{ message: string }>(`/api/v2/transactions/${transactionId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.transactions.all() })
    },
    onError: (error) => {
      console.error('Cancel transaction failed:', error)
    },
  })
}

/**
 * Mark a transaction as failed (admin only)
 */
export function useFailTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ transactionId, reason, failureCode }: { transactionId: string; reason: string; failureCode?: string }) =>
      fetchApi<{ message: string }>(`/api/v2/transactions/${transactionId}/fail`, {
        method: 'POST',
        body: JSON.stringify({ reason, failureCode }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.transactions.all() })
    },
    onError: (error) => {
      console.error('Fail transaction failed:', error)
    },
  })
}

/**
 * Refund a completed transaction (admin only)
 */
export function useRefundTransaction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ transactionId, reason }: { transactionId: string; reason: string }) =>
      fetchApi<{ message: string; refundReference: string }>(`/api/v2/transactions/${transactionId}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.transactions.all() })
      queryClient.invalidateQueries({ queryKey: walletKeys.balance() })
    },
    onError: (error) => {
      console.error('Refund transaction failed:', error)
    },
  })
}
