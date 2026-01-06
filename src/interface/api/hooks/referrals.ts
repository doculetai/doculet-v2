'use client'

/**
 * Referral API Hooks
 *
 * React Query hooks for referral program management.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (API-specific)
// ============================================================================

export type ReferralStatusType = 'pending' | 'signed_up' | 'qualified' | 'expired'

export interface ReferralStatsResponse {
  referralCode: string
  referralLink: string
  totalReferrals: number
  successfulReferrals: number
  pendingReferrals: number
  totalCreditsEarned: number
  availableCredits: number
}

export interface ReferredUserDTO {
  id: string
  name: string
  email: string
  status: ReferralStatusType
  signedUpAt: string
  qualifiedAt?: string
  rewardAmount: number
  rewardStatus: 'pending' | 'credited' | 'expired'
}

export interface ReferralFilters {
  status?: ReferralStatusType
  dateFrom?: string
  dateTo?: string
}

export interface ReferralListResponse {
  items: ReferredUserDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const referralKeys = {
  all: () => [...studentKeys.all(), 'referrals'] as const,
  stats: () => [...referralKeys.all(), 'stats'] as const,
  list: (filters?: ReferralFilters) => [...referralKeys.all(), 'list', filters] as const,
}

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
 * Fetch referral program statistics
 */
export function useReferralStats() {
  return useQuery({
    queryKey: referralKeys.stats(),
    queryFn: () => fetchApi<ReferralStatsResponse>('/api/v2/referrals/stats'),
  })
}

/**
 * Fetch list of referred users
 */
export function useReferrals(
  filters?: ReferralFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: referralKeys.list(filters),
    queryFn: () =>
      fetchApi<ReferralListResponse>(`/api/v2/referrals?${params.toString()}`),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Generate a new referral code
 */
export function useGenerateReferralCode() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: () =>
      fetchApi<{ referralCode: string; referralLink: string }>(
        '/api/v2/referrals/generate-code',
        { method: 'POST' }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: referralKeys.stats() })
    },
  })
}

/**
 * Share referral via email
 */
export function useShareReferralEmail() {
  return useMutation({
    mutationFn: (data: { emails: string[]; message?: string }) =>
      fetchApi<{ sent: number }>('/api/v2/referrals/share/email', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
  })
}
