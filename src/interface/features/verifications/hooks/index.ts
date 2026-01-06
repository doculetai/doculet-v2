'use client'

/**
 * Verification Feature Hooks
 *
 * React Query hooks for verification operations.
 * Uses feature-based API functions.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys, adminKeys } from '@/interface/api/query-keys'
import {
  fetchVerifications,
  fetchVerification,
  fetchVerificationQueue,
  fetchVerificationStatistics,
  fetchMyVerifications,
  requestVerification,
  completeVerification,
  rejectVerification,
  cancelVerification,
} from '../api'
import type {
  VerificationFilters,
  RequestVerificationData,
  CompleteVerificationRequest,
  RejectVerificationRequest,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const verificationKeys = {
  all: () => ['verifications'] as const,
  list: (filters?: VerificationFilters) =>
    ['verifications', 'list', filters] as const,
  detail: (id: string) => ['verifications', 'detail', id] as const,
  queue: () => ['verifications', 'queue'] as const,
  statistics: () => ['verifications', 'statistics'] as const,
} as const

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch list of verifications
 */
export function useVerifications(
  filters?: VerificationFilters,
  page: number = 1,
  limit: number = 10
) {
  return useQuery({
    queryKey: verificationKeys.list(filters),
    queryFn: () => fetchVerifications(filters, page, limit),
  })
}

/**
 * Hook to fetch a single verification by ID
 */
export function useVerification(verificationId: string) {
  return useQuery({
    queryKey: verificationKeys.detail(verificationId),
    queryFn: () => fetchVerification(verificationId),
    enabled: !!verificationId,
  })
}

/**
 * Hook to fetch verification queue (for admin review)
 */
export function useVerificationQueue() {
  return useQuery({
    queryKey: adminKeys.verifications.queue(),
    queryFn: fetchVerificationQueue,
  })
}

/**
 * Hook to fetch verification statistics
 */
export function useVerificationStatistics(dateFrom?: string, dateTo?: string) {
  return useQuery({
    queryKey: verificationKeys.statistics(),
    queryFn: () => fetchVerificationStatistics(dateFrom, dateTo),
  })
}

/**
 * Hook to fetch student's verifications
 */
export function useMyVerifications(filters?: VerificationFilters) {
  return useQuery({
    queryKey: studentKeys.verifications.list(filters),
    queryFn: () => fetchMyVerifications(filters),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to request a new verification
 */
export function useRequestVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RequestVerificationData) => requestVerification(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: studentKeys.verifications.all(),
      })
    },
  })
}

/**
 * Hook to complete verification review (admin action)
 */
export function useCompleteVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CompleteVerificationRequest) => completeVerification(request),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: verificationKeys.detail(variables.verificationId),
      })
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: adminKeys.verifications.queue(),
      })
    },
  })
}

/**
 * Hook to reject verification (admin action)
 */
export function useRejectVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: RejectVerificationRequest) => rejectVerification(request),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: verificationKeys.detail(variables.verificationId),
      })
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: adminKeys.verifications.queue(),
      })
    },
  })
}

/**
 * Hook to cancel a pending verification (student action)
 */
export function useCancelVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: cancelVerification,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: studentKeys.verifications.all(),
      })
    },
  })
}
