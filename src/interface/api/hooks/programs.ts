'use client'

/**
 * Program API Hooks
 *
 * React Query hooks for university program management operations.
 * Used by universities to manage programs and students to browse them.
 * Uses application DTOs for type-safe contracts.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  ProgramDTO,
  ProgramSummaryDTO,
} from '@/application/university/dto/program-dto'
import { universityKeys, studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (Request types and responses not in DTOs)
// ============================================================================

export interface ProgramFilters {
  universityId?: string
  type?: ProgramDTO['type']
  department?: string
  isActive?: boolean
  hasIntake?: boolean
  search?: string
}

export interface ProgramListResponse {
  items: ProgramSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface ProgramFunding {
  tuitionKobo: number
  currency: string
  scholarshipsAvailable: boolean
  financialAidAvailable: boolean
}

export interface ProgramIntake {
  term: string
  year: number
  startDate: string
  endDate: string
  applicationDeadline: string
  isActive: boolean
}

export interface ApplicationDeadline {
  term: string
  year: number
  deadline: string
  isActive: boolean
}

export interface CreateProgramRequest {
  universityId: string
  name: string
  code: string
  type: ProgramDTO['type']
  department: string
  funding: ProgramFunding
  intakes: ProgramIntake[]
  description?: string
  applicationDeadlines?: ApplicationDeadline[]
}

export interface UpdateProgramRequest {
  name?: string
  code?: string
  type?: ProgramDTO['type']
  department?: string
  funding?: ProgramFunding
  intakes?: ProgramIntake[]
  description?: string
  applicationDeadlines?: ApplicationDeadline[]
  isActive?: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const programKeys = {
  all: () => ['programs'] as const,
  list: (filters?: ProgramFilters) => ['programs', 'list', filters] as const,
  detail: (id: string) => ['programs', 'detail', id] as const,
  byUniversity: (universityId: string) =>
    ['programs', 'university', universityId] as const,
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
 * Fetch programs list (public endpoint)
 */
export function usePrograms(
  filters?: ProgramFilters,
  page: number = 1,
  limit: number = 10
) {
  const queryParams = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  })

  if (filters?.universityId) {
    queryParams.append('universityId', filters.universityId)
  }
  if (filters?.type) {
    queryParams.append('type', filters.type)
  }
  if (filters?.department) {
    queryParams.append('department', filters.department)
  }
  if (filters?.isActive !== undefined) {
    queryParams.append('isActive', filters.isActive.toString())
  }
  if (filters?.hasIntake !== undefined) {
    queryParams.append('hasIntake', filters.hasIntake.toString())
  }
  if (filters?.search) {
    queryParams.append('search', filters.search)
  }

  return useQuery({
    queryKey: programKeys.list(filters),
    queryFn: () =>
      fetchApi<ProgramListResponse>(
        `/api/v2/programs?${queryParams.toString()}`
      ),
  })
}

/**
 * Fetch a single program by ID
 */
export function useProgram(programId: string) {
  return useQuery({
    queryKey: programKeys.detail(programId),
    queryFn: () => fetchApi<ProgramDTO>(`/api/v2/programs/${programId}`),
    enabled: !!programId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new program (university admin only)
 */
export function useCreateProgram() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateProgramRequest) =>
      fetchApi<{ id: string }>('/api/v2/programs', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: programKeys.all() })
      queryClient.invalidateQueries({ queryKey: universityKeys.all() })
    },
  })
}

/**
 * Update a program (university admin only)
 */
export function useUpdateProgram() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: UpdateProgramRequest
    }) =>
      fetchApi<ProgramDTO>(`/api/v2/programs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id, data: newData }) => {
      await queryClient.cancelQueries({ queryKey: programKeys.detail(id) })

      const previous = queryClient.getQueryData<ProgramDTO>(
        programKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<ProgramDTO>(programKeys.detail(id), {
          ...previous,
          ...newData,
        } as ProgramDTO)
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          programKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: programKeys.detail(variables.id),
      })
      queryClient.invalidateQueries({ queryKey: programKeys.all() })
      queryClient.invalidateQueries({ queryKey: universityKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.applications.all() })
    },
  })
}

/**
 * Delete a program (university admin only)
 */
export function useDeleteProgram() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>(`/api/v2/programs/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: programKeys.all() })
      queryClient.invalidateQueries({ queryKey: universityKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.applications.all() })
    },
  })
}

// Re-export DTO types for convenience
export type { ProgramDTO, ProgramSummaryDTO }
