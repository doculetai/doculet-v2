'use client'

/**
 * Enrollment API Hooks
 *
 * React Query hooks for enrollment management operations.
 * Used by students to manage their university enrollments.
 * Uses application DTOs for type-safe contracts.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  EnrollmentDTO,
  EnrollmentSummaryDTO,
} from '@/application/university/dto/enrollment-dto'
import { studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (Request types and responses not in DTOs)
// ============================================================================

export interface EnrollmentFilters {
  status?: EnrollmentDTO['status']
  programId?: string
  universityId?: string
  isActive?: boolean
}

export interface EnrollmentListResponse {
  items: EnrollmentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateEnrollmentRequest {
  applicationId: string
  expectedGraduationDate?: string
}

export interface ConfirmEnrollmentRequest {
  notes?: string
}

export interface CancelEnrollmentRequest {
  reason: string
}

export interface DeferEnrollmentRequest {
  deferUntil: string
  reason?: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const enrollmentKeys = {
  all: () => ['enrollments'] as const,
  list: (filters?: EnrollmentFilters) =>
    ['enrollments', 'list', filters] as const,
  detail: (id: string) => ['enrollments', 'detail', id] as const,
  active: () => ['enrollments', 'active'] as const,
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
 * Fetch enrollments list
 */
export function useEnrollments(
  filters?: EnrollmentFilters,
  page: number = 1,
  limit: number = 10
) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })

  if (filters?.status) {
    queryParams.append('status', filters.status)
  }
  if (filters?.programId) {
    queryParams.append('programId', filters.programId)
  }
  if (filters?.universityId) {
    queryParams.append('universityId', filters.universityId)
  }
  if (filters?.isActive !== undefined) {
    queryParams.append('isActive', filters.isActive.toString())
  }

  return useQuery({
    queryKey: enrollmentKeys.list(filters),
    queryFn: () =>
      fetchApi<EnrollmentListResponse>(
        `/api/v2/enrollments?${queryParams.toString()}`
      ),
  })
}

/**
 * Fetch a single enrollment by ID
 */
export function useEnrollment(enrollmentId: string) {
  return useQuery({
    queryKey: enrollmentKeys.detail(enrollmentId),
    queryFn: () => fetchApi<EnrollmentDTO>(`/api/v2/enrollments/${enrollmentId}`),
    enabled: !!enrollmentId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new enrollment (accept offer)
 */
export function useCreateEnrollment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateEnrollmentRequest) =>
      fetchApi<{ id: string }>('/api/v2/enrollments', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.applications.all() })
    },
  })
}

/**
 * Confirm an enrollment
 */
export function useConfirmEnrollment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data?: ConfirmEnrollmentRequest
    }) =>
      fetchApi<EnrollmentDTO>(`/api/v2/enrollments/${id}/confirm`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      }),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: enrollmentKeys.detail(id) })

      const previous = queryClient.getQueryData<EnrollmentDTO>(
        enrollmentKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<EnrollmentDTO>(enrollmentKeys.detail(id), {
          ...previous,
          status: 'active',
          activatedAt: new Date().toISOString(),
          isActive: true,
        })
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          enrollmentKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: enrollmentKeys.detail(variables.id),
      })
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.all() })
    },
  })
}

/**
 * Cancel an enrollment
 */
export function useCancelEnrollment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: CancelEnrollmentRequest
    }) =>
      fetchApi<EnrollmentDTO>(`/api/v2/enrollments/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: enrollmentKeys.detail(id) })

      const previous = queryClient.getQueryData<EnrollmentDTO>(
        enrollmentKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<EnrollmentDTO>(enrollmentKeys.detail(id), {
          ...previous,
          status: 'withdrawn',
          withdrawnAt: new Date().toISOString(),
          isActive: false,
        })
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          enrollmentKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: enrollmentKeys.detail(variables.id),
      })
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.all() })
    },
  })
}

/**
 * Defer an enrollment
 */
export function useDeferEnrollment() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: DeferEnrollmentRequest
    }) =>
      fetchApi<EnrollmentDTO>(`/api/v2/enrollments/${id}/defer`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id }) => {
      await queryClient.cancelQueries({ queryKey: enrollmentKeys.detail(id) })

      const previous = queryClient.getQueryData<EnrollmentDTO>(
        enrollmentKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<EnrollmentDTO>(enrollmentKeys.detail(id), {
          ...previous,
          status: 'deferred',
          isActive: false,
        })
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          enrollmentKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: enrollmentKeys.detail(variables.id),
      })
      queryClient.invalidateQueries({ queryKey: enrollmentKeys.all() })
    },
  })
}

// Re-export DTO types for convenience
export type { EnrollmentDTO, EnrollmentSummaryDTO }
