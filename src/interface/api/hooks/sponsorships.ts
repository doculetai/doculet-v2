'use client'

/**
 * Sponsorship API Hooks
 *
 * React Query hooks for sponsorship management operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys, sponsorKeys } from '@/interface/api/query-keys'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  SponsorshipDTO,
  SponsorshipSummaryDTO,
  SponsoredStudentDTO,
} from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export interface SponsorshipFilters {
  status?: 'pending' | 'active' | 'suspended' | 'terminated' | 'expired'
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface SponsorshipListResponse {
  items: SponsorshipSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface SponsorshipStatisticsResponse {
  totalSponsorships: number
  activeSponsorships: number
  pendingSponsorships: number
  totalCreditsAllocated: number
  totalCreditsUsed: number
  averageCreditsPerStudent: number
}

export interface CreateSponsorshipRequest {
  studentEmail: string
  creditLimit: number
  commitment?: {
    duration: number
    unit: 'months' | 'years'
  }
  message?: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const sponsorshipKeys = {
  all: () => ['sponsorships'] as const,
  list: (filters?: SponsorshipFilters) =>
    ['sponsorships', 'list', filters] as const,
  detail: (id: string) => ['sponsorships', 'detail', id] as const,
  statistics: () => ['sponsorships', 'statistics'] as const,
  received: () => ['sponsorships', 'received'] as const,
  given: () => ['sponsorships', 'given'] as const,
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
 * Fetch sponsorships list
 */
export function useSponsorships(
  filters?: SponsorshipFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: sponsorshipKeys.list(filters),
    queryFn: () =>
      fetchApi<SponsorshipListResponse>(
        `/api/v2/sponsorships?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single sponsorship by ID
 */
export function useSponsorship(sponsorshipId: string) {
  return useQuery({
    queryKey: sponsorshipKeys.detail(sponsorshipId),
    queryFn: () => fetchApi<SponsorshipDTO>(`/api/v2/sponsorships/${sponsorshipId}`),
    enabled: !!sponsorshipId,
  })
}

/**
 * Fetch sponsorship statistics (for sponsors)
 */
export function useSponsorshipStatistics() {
  return useQuery({
    queryKey: sponsorshipKeys.statistics(),
    queryFn: () =>
      fetchApi<SponsorshipStatisticsResponse>('/api/v2/sponsorships/statistics'),
  })
}

/**
 * Fetch students being sponsored (for sponsors dashboard)
 */
export function useSponsoredStudents(page: number = 1, limit: number = 10) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))
  params.set('status', 'active')

  return useQuery({
    queryKey: sponsorKeys.students.list(),
    queryFn: () =>
      fetchApi<{ items: SponsoredStudentDTO[]; total: number }>(
        `/api/v2/sponsorships?${params.toString()}`
      ),
  })
}

/**
 * Fetch sponsors for a student (student dashboard)
 */
export function useMySponsors() {
  return useQuery({
    queryKey: studentKeys.sponsors.list(),
    queryFn: () =>
      fetchApi<SponsorshipListResponse>('/api/v2/sponsorships?status=active'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new sponsorship (sponsor invites a student)
 */
export function useCreateSponsorship() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateSponsorshipRequest) =>
      fetchApi<SponsorshipDTO>('/api/v2/sponsorships', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: sponsorshipKeys.all() })
      queryClient.invalidateQueries({ queryKey: sponsorKeys.students.all() })
    },
  })
}

/**
 * Accept a sponsorship offer (student action)
 */
export function useAcceptSponsorship() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (sponsorshipId: string) =>
      fetchApi<SponsorshipDTO>(`/api/v2/sponsorships/${sponsorshipId}/accept`, {
        method: 'POST',
      }),
    onSuccess: (_data, sponsorshipId) => {
      queryClient.invalidateQueries({
        queryKey: sponsorshipKeys.detail(sponsorshipId),
      })
      queryClient.invalidateQueries({ queryKey: sponsorshipKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.sponsors.all() })
    },
  })
}

/**
 * Reject a sponsorship offer (student action)
 */
export function useRejectSponsorship() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { sponsorshipId: string; reason?: string }) =>
      fetchApi<SponsorshipDTO>(`/api/v2/sponsorships/${data.sponsorshipId}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: data.reason }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: sponsorshipKeys.detail(variables.sponsorshipId),
      })
      queryClient.invalidateQueries({ queryKey: sponsorshipKeys.all() })
    },
  })
}

/**
 * Terminate an active sponsorship (sponsor action)
 */
export function useTerminateSponsorship() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { sponsorshipId: string; reason?: string }) =>
      fetchApi<SponsorshipDTO>(
        `/api/v2/sponsorships/${data.sponsorshipId}/terminate`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: data.reason }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: sponsorshipKeys.detail(variables.sponsorshipId),
      })
      queryClient.invalidateQueries({ queryKey: sponsorshipKeys.all() })
      queryClient.invalidateQueries({ queryKey: sponsorKeys.students.all() })
    },
  })
}

/**
 * Update sponsorship credit limit (sponsor action)
 */
export function useUpdateSponsorshipCredits() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { sponsorshipId: string; creditLimit: number }) =>
      fetchApi<SponsorshipDTO>(`/api/v2/sponsorships/${data.sponsorshipId}`, {
        method: 'PATCH',
        body: JSON.stringify({ creditLimit: data.creditLimit }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: sponsorshipKeys.detail(variables.sponsorshipId),
      })
      queryClient.invalidateQueries({ queryKey: sponsorshipKeys.all() })
    },
  })
}
