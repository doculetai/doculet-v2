'use client'

/**
 * Attestation API Hooks
 *
 * React Query hooks for attestation management operations.
 * Used by students to create attestation requests and sponsors to sign them.
 * Uses application DTOs for type-safe contracts.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  AttestationDTO,
  AttestationSummaryDTO,
} from '@/application/sponsorship/dto/attestation-dto'
import { sponsorKeys, studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (Request types and responses not in DTOs)
// ============================================================================

export interface AttestationFilters {
  status?: AttestationDTO['status']
  sponsorshipId?: string
  dateFrom?: string
  dateTo?: string
}

export interface AttestationListResponse {
  items: AttestationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateAttestationRequest {
  sponsorshipId: string
  documentId: string
  expiresInDays?: number
}

export interface SignAttestationRequest {
  signature?: string
  notes?: string
}

export interface RejectAttestationRequest {
  reason: string
}

// ============================================================================
// Query Keys
// ============================================================================

export const attestationKeys = {
  all: () => ['attestations'] as const,
  list: (filters?: AttestationFilters) =>
    ['attestations', 'list', filters] as const,
  detail: (id: string) => ['attestations', 'detail', id] as const,
  pending: () => ['attestations', 'pending'] as const,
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
 * Fetch attestations list
 */
export function useAttestations(
  filters?: AttestationFilters,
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
  if (filters?.sponsorshipId) {
    queryParams.append('sponsorshipId', filters.sponsorshipId)
  }
  if (filters?.dateFrom) {
    queryParams.append('dateFrom', filters.dateFrom)
  }
  if (filters?.dateTo) {
    queryParams.append('dateTo', filters.dateTo)
  }

  return useQuery({
    queryKey: attestationKeys.list(filters),
    queryFn: () =>
      fetchApi<AttestationListResponse>(
        `/api/v2/attestations?${queryParams.toString()}`
      ),
  })
}

/**
 * Fetch a single attestation by ID
 */
export function useAttestation(attestationId: string) {
  return useQuery({
    queryKey: attestationKeys.detail(attestationId),
    queryFn: () => fetchApi<AttestationDTO>(`/api/v2/attestations/${attestationId}`),
    enabled: !!attestationId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new attestation request
 */
export function useCreateAttestation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateAttestationRequest) =>
      fetchApi<{ id: string }>('/api/v2/attestations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: attestationKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.all() })
    },
  })
}

/**
 * Sign an attestation (sponsor action)
 */
export function useSignAttestation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: SignAttestationRequest
    }) =>
      fetchApi<AttestationDTO>(`/api/v2/attestations/${id}/sign`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id, data: newData }) => {
      await queryClient.cancelQueries({ queryKey: attestationKeys.detail(id) })

      const previous = queryClient.getQueryData<AttestationDTO>(
        attestationKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<AttestationDTO>(attestationKeys.detail(id), {
          ...previous,
          status: 'signed',
          signedAt: new Date().toISOString(),
          signatureData: newData.signature ?? null,
          isSigned: true,
        })
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          attestationKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: attestationKeys.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: attestationKeys.all() })
      queryClient.invalidateQueries({ queryKey: sponsorKeys.attestations.all() })
    },
  })
}

/**
 * Approve an attestation (sponsor action - alias for sign)
 */
export function useApproveAttestation() {
  return useSignAttestation()
}

/**
 * Reject an attestation (sponsor action)
 */
export function useRejectAttestation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: RejectAttestationRequest
    }) =>
      fetchApi<AttestationDTO>(`/api/v2/attestations/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onMutate: async ({ id, data: newData }) => {
      await queryClient.cancelQueries({ queryKey: attestationKeys.detail(id) })

      const previous = queryClient.getQueryData<AttestationDTO>(
        attestationKeys.detail(id)
      )

      if (previous) {
        queryClient.setQueryData<AttestationDTO>(attestationKeys.detail(id), {
          ...previous,
          status: 'rejected',
          reviewNotes: newData.reason,
        })
      }

      return { previous }
    },
    onError: (_err, variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(
          attestationKeys.detail(variables.id),
          context.previous
        )
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: attestationKeys.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: attestationKeys.all() })
      queryClient.invalidateQueries({ queryKey: sponsorKeys.attestations.all() })
    },
  })
}

/**
 * Update an attestation (limited fields)
 */
export function useUpdateAttestation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data: Partial<CreateAttestationRequest>
    }) =>
      fetchApi<AttestationDTO>(`/api/v2/attestations/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: attestationKeys.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: attestationKeys.all() })
    },
  })
}

/**
 * Delete an attestation (student can cancel pending attestations)
 */
export function useDeleteAttestation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>(`/api/v2/attestations/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: attestationKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.all() })
      queryClient.invalidateQueries({ queryKey: sponsorKeys.attestations.all() })
    },
  })
}

// Re-export DTO types for convenience
export type { AttestationDTO, AttestationSummaryDTO }
