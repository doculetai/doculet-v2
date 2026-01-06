'use client'

/**
 * Applications API Hooks
 *
 * React Query hooks for university application operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type { ApplicationDTO, ApplicationSummaryDTO } from '@/application/dto'

// ============================================================================
// Request/Response Types (API-specific)
// ============================================================================

export type ApplicationStatusType = 'pending' | 'under_review' | 'approved' | 'rejected'

export interface ApplicationFilters {
  status?: ApplicationStatusType
  program?: string
  faculty?: string
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface ApplicationListResponse {
  items: ApplicationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface ApplicationStatisticsResponse {
  totalApplications: number
  pendingApplications: number
  underReviewApplications: number
  approvedApplications: number
  rejectedApplications: number
  averageProcessingTime?: number
}

export interface ReviewApplicationData {
  applicationId: string
  status: 'approved' | 'rejected'
  notes?: string
}

export interface BulkReviewData {
  applicationIds: string[]
  status: 'approved' | 'rejected'
  notes?: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const applicationKeys = {
  all: () => ['applications'] as const,
  list: (filters?: ApplicationFilters) => ['applications', 'list', filters] as const,
  detail: (id: string) => ['applications', 'detail', id] as const,
  statistics: () => ['applications', 'statistics'] as const,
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
 * Fetch list of applications
 */
export function useApplications(
  filters?: ApplicationFilters,
  page: number = 1,
  limit: number = 20
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.program) params.set('program', filters.program)
  if (filters?.faculty) params.set('faculty', filters.faculty)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: applicationKeys.list(filters),
    queryFn: () =>
      fetchApi<ApplicationListResponse>(
        `/api/v2/applications?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single application by ID
 */
export function useApplication(applicationId: string) {
  return useQuery({
    queryKey: applicationKeys.detail(applicationId),
    queryFn: () =>
      fetchApi<ApplicationDTO>(`/api/v2/applications/${applicationId}`),
    enabled: !!applicationId,
  })
}

/**
 * Fetch application statistics
 */
export function useApplicationStatistics() {
  return useQuery({
    queryKey: applicationKeys.statistics(),
    queryFn: () =>
      fetchApi<ApplicationStatisticsResponse>('/api/v2/applications/statistics'),
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Review an application (approve or reject)
 */
export function useReviewApplication() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: ReviewApplicationData) =>
      fetchApi<ApplicationDTO>(
        `/api/v2/applications/${data.applicationId}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            status: data.status,
            notes: data.notes,
          }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: applicationKeys.detail(variables.applicationId),
      })
      queryClient.invalidateQueries({ queryKey: applicationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: applicationKeys.statistics(),
      })
    },
  })
}

/**
 * Bulk review applications
 */
export function useBulkReviewApplications() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: BulkReviewData) =>
      fetchApi<{ processed: number; failed: number }>(
        '/api/v2/applications/bulk-review',
        {
          method: 'POST',
          body: JSON.stringify(data),
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: applicationKeys.all() })
      queryClient.invalidateQueries({
        queryKey: applicationKeys.statistics(),
      })
    },
  })
}

/**
 * Mark application as under review
 */
export function useStartReview() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (applicationId: string) =>
      fetchApi<ApplicationDTO>(
        `/api/v2/applications/${applicationId}/start-review`,
        { method: 'POST' }
      ),
    onSuccess: (_data, applicationId) => {
      queryClient.invalidateQueries({
        queryKey: applicationKeys.detail(applicationId),
      })
      queryClient.invalidateQueries({ queryKey: applicationKeys.all() })
    },
  })
}

/**
 * Request additional documents from applicant
 */
export function useRequestDocuments() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      applicationId: string
      documentTypes: string[]
      message?: string
    }) =>
      fetchApi<ApplicationDTO>(
        `/api/v2/applications/${data.applicationId}/request-documents`,
        {
          method: 'POST',
          body: JSON.stringify({
            documentTypes: data.documentTypes,
            message: data.message,
          }),
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: applicationKeys.detail(variables.applicationId),
      })
    },
  })
}
