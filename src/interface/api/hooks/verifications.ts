'use client'

/**
 * Verification API Hooks
 *
 * React Query hooks for document and identity verification operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys, adminKeys, sponsorKeys } from '@/interface/api/query-keys'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  VerificationDTO,
  VerificationSummaryDTO,
  VerificationResultDTO,
  VerificationStatisticsDTO,
  PendingReviewDTO,
} from '@/application/dto'
import type { VerificationStatusType } from '@/domain/verification/value-objects/verification-status'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import type { RiskLevelType } from '@/domain/shared/value-objects/risk-level'

// ============================================================================
// Request/Response Types (API-specific, not duplicating domain)
// ============================================================================

export interface VerificationFilters {
  status?: VerificationStatusType
  tier?: VerificationTierType
  riskLevel?: RiskLevelType
  dateFrom?: string
  dateTo?: string
}

export interface VerificationListResponse {
  items: VerificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface RequestVerificationData {
  documentId: string
  tier?: VerificationTierType
}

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
 * Fetch list of verifications
 */
export function useVerifications(
  filters?: VerificationFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.tier) params.set('tier', filters.tier)
  if (filters?.riskLevel) params.set('riskLevel', filters.riskLevel)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: verificationKeys.list(filters),
    queryFn: () =>
      fetchApi<VerificationListResponse>(
        `/api/v2/verifications?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single verification by ID
 */
export function useVerification(verificationId: string) {
  return useQuery({
    queryKey: verificationKeys.detail(verificationId),
    queryFn: () =>
      fetchApi<VerificationDTO>(`/api/v2/verifications/${verificationId}`),
    enabled: !!verificationId,
  })
}

/**
 * Fetch verification queue (for admin review)
 */
export function useVerificationQueue() {
  return useQuery({
    queryKey: adminKeys.verifications.queue(),
    queryFn: () =>
      fetchApi<{ items: PendingReviewDTO[]; total: number }>(
        '/api/v2/admin/verifications/queue'
      ),
  })
}

/**
 * Fetch verification statistics
 */
export function useVerificationStatistics(dateFrom?: string, dateTo?: string) {
  const params = new URLSearchParams()
  if (dateFrom) params.set('dateFrom', dateFrom)
  if (dateTo) params.set('dateTo', dateTo)

  return useQuery({
    queryKey: verificationKeys.statistics(),
    queryFn: () =>
      fetchApi<VerificationStatisticsDTO>(
        `/api/v2/verifications/statistics?${params.toString()}`
      ),
  })
}

/**
 * Fetch student's verifications
 */
export function useMyVerifications(filters?: VerificationFilters) {
  return useQuery({
    queryKey: studentKeys.verifications.list(filters),
    queryFn: () => {
      const params = new URLSearchParams()
      if (filters?.status) params.set('status', filters.status)
      if (filters?.tier) params.set('tier', filters.tier)
      const query = params.toString()
      return fetchApi<VerificationListResponse>(
        `/api/v2/verifications${query ? `?${query}` : ''}`
      )
    },
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Request a new verification
 */
export function useRequestVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: RequestVerificationData) =>
      fetchApi<VerificationDTO>('/api/v2/verifications', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: studentKeys.verifications.all(),
      })
    },
  })
}

/**
 * Complete verification review (admin action)
 */
export function useCompleteVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      verificationId: string
      result: Omit<VerificationResultDTO, 'id' | 'executedAt' | 'durationMs'>
      notes?: string
    }) =>
      fetchApi<VerificationDTO>(
        `/api/v2/admin/verifications/${data.verificationId}/complete`,
        {
          method: 'POST',
          body: JSON.stringify({
            result: data.result,
            notes: data.notes,
          }),
        }
      ),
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
 * Reject verification (admin action)
 */
export function useRejectVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { verificationId: string; reason: string }) =>
      fetchApi<VerificationDTO>(
        `/api/v2/admin/verifications/${data.verificationId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: data.reason }),
        }
      ),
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
 * Cancel a pending verification (student action)
 */
export function useCancelVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (verificationId: string) =>
      fetchApi<void>(`/api/v2/verifications/${verificationId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: studentKeys.verifications.all(),
      })
    },
  })
}

// ============================================================================
// Sponsor Verification Hooks
// ============================================================================

/**
 * Fetch sponsor verifications (delegates to sponsor hooks)
 */
export function useSponsorVerifications(
  filters?: {
    status?: VerificationStatusType
    tier?: VerificationTierType
    studentId?: string
  },
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.tier) params.set('tier', filters.tier)
  if (filters?.studentId) params.set('studentId', filters.studentId)

  return useQuery({
    queryKey: ['sponsor', 'verifications', 'list', filters],
    queryFn: () =>
      fetchApi<VerificationListResponse>(
        `/api/v2/sponsor/verifications?${params.toString()}`
      ),
  })
}

/**
 * Approve a sponsor verification
 */
export function useApproveSponsorVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (verificationId: string) =>
      fetchApi<VerificationDTO>(
        `/api/v2/sponsor/verifications/${verificationId}/approve`,
        {
          method: 'POST',
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: verificationKeys.detail(variables),
      })
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: ['sponsor', 'verifications'],
      })
    },
  })
}

/**
 * Reject a sponsor verification
 */
export function useRejectSponsorVerification() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      verificationId,
      reason,
    }: {
      verificationId: string
      reason?: string
    }) =>
      fetchApi<VerificationDTO>(
        `/api/v2/sponsor/verifications/${verificationId}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({ reason }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: verificationKeys.detail(variables.verificationId),
      })
      queryClient.invalidateQueries({ queryKey: verificationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: ['sponsor', 'verifications'],
      })
    },
  })
}

// Re-export types for sponsor verifications
export type SponsorVerification = VerificationSummaryDTO
