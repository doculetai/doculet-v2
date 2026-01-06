'use client'

/**
 * Payment Feature Hooks
 *
 * React Query hooks for payment operations.
 * Uses feature-based API functions.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchCreditPackages,
  fetchPayments,
  fetchPayment,
  fetchPaymentPreferences,
  initializePayment,
  verifyPayment,
  refundPayment,
  updatePaymentPreferences,
} from '../api'
import type {
  PaymentFilters,
  InitializePaymentRequest,
  RefundPaymentRequest,
} from '../types'
import type { PaymentPreferencesDTO } from '@/application/dto'

// ============================================================================
// Query Keys
// ============================================================================

export const paymentKeys = {
  all: () => ['payments'] as const,
  list: (filters?: PaymentFilters, page?: number, limit?: number) =>
    ['payments', 'list', filters, page, limit] as const,
  detail: (reference: string) => ['payments', 'detail', reference] as const,
  packages: () => ['payments', 'packages'] as const,
  preferences: () => ['payments', 'preferences'] as const,
} as const

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch available credit packages (subscription plans)
 */
export function useCreditPackages() {
  return useQuery({
    queryKey: paymentKeys.packages(),
    queryFn: fetchCreditPackages,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to fetch user's payment history
 */
export function usePayments(
  filters?: PaymentFilters,
  page: number = 1,
  limit: number = 20
) {
  return useQuery({
    queryKey: paymentKeys.list(filters, page, limit),
    queryFn: () => fetchPayments(filters, page, limit),
  })
}

/**
 * Hook to fetch a single payment by reference
 */
export function usePayment(reference: string) {
  return useQuery({
    queryKey: paymentKeys.detail(reference),
    queryFn: () => fetchPayment(reference),
    enabled: !!reference,
  })
}

/**
 * Hook to fetch user's payment preferences
 */
export function usePaymentPreferences() {
  return useQuery({
    queryKey: paymentKeys.preferences(),
    queryFn: fetchPaymentPreferences,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to initialize a new payment
 */
export function useInitializePayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: InitializePaymentRequest) => initializePayment(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
    },
  })
}

/**
 * Hook to verify a payment
 */
export function useVerifyPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: verifyPayment,
    onSuccess: (_, reference) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(reference) })
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
      // Also invalidate wallet balance since payment might have funded it
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}

/**
 * Hook to refund a payment
 */
export function useRefundPayment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: RefundPaymentRequest) => refundPayment(request),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.detail(variables.reference) })
      queryClient.invalidateQueries({ queryKey: paymentKeys.all() })
      // Also invalidate wallet balance since refund might affect it
      queryClient.invalidateQueries({ queryKey: ['wallet'] })
    },
  })
}

/**
 * Hook to update user's payment preferences
 */
export function useUpdatePaymentPreferences() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (preferences: Partial<PaymentPreferencesDTO>) =>
      updatePaymentPreferences(preferences),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.preferences() })
    },
  })
}
