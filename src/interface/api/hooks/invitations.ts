'use client'

/**
 * Invitation API Hooks
 *
 * React Query hooks for sponsorship invitation management operations.
 * Used by students to send invitations to potential sponsors.
 * Uses application DTOs for type-safe contracts.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type {
  InvitationDTO,
  InvitationSummaryDTO,
} from '@/application/sponsorship/dto/invitation-dto'
import { studentKeys } from '@/interface/api/query-keys'

// ============================================================================
// Types (Request types and responses not in DTOs)
// ============================================================================

export interface InvitationFilters {
  status?: InvitationDTO['status']
  search?: string
}

export interface InvitationListResponse {
  items: InvitationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface CreateInvitationRequest {
  sponsorName: string
  sponsorEmail: string
  relationship?: string
  message?: string
  expiresInDays?: number
}

export interface ResendInvitationRequest {
  expiresInDays?: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const invitationKeys = {
  all: () => ['invitations'] as const,
  list: (filters?: InvitationFilters) =>
    ['invitations', 'list', filters] as const,
  detail: (id: string) => ['invitations', 'detail', id] as const,
  pending: () => ['invitations', 'pending'] as const,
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
 * Fetch invitations list
 */
export function useInvitations(
  filters?: InvitationFilters,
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
  if (filters?.search) {
    queryParams.append('search', filters.search)
  }

  return useQuery({
    queryKey: invitationKeys.list(filters),
    queryFn: () =>
      fetchApi<InvitationListResponse>(
        `/api/v2/invitations?${queryParams.toString()}`
      ),
  })
}

/**
 * Fetch a single invitation by ID
 */
export function useInvitation(invitationId: string) {
  return useQuery({
    queryKey: invitationKeys.detail(invitationId),
    queryFn: () => fetchApi<InvitationDTO>(`/api/v2/invitations/${invitationId}`),
    enabled: !!invitationId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Create a new invitation
 */
export function useCreateInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateInvitationRequest) =>
      fetchApi<{ id: string }>('/api/v2/invitations', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.sponsors.all() })
    },
  })
}

/**
 * Accept an invitation (sponsor action - via token)
 */
export function useAcceptInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: string) =>
      fetchApi<{ sponsorshipId: string }>(
        `/api/v2/invitations/accept?token=${token}`,
        {
          method: 'POST',
        }
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all() })
      queryClient.invalidateQueries({ queryKey: studentKeys.sponsors.all() })
    },
  })
}

/**
 * Decline an invitation (sponsor action - via token)
 */
export function useDeclineInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: string) =>
      fetchApi<void>(`/api/v2/invitations/decline?token=${token}`, {
        method: 'POST',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all() })
    },
  })
}

/**
 * Resend an invitation
 */
export function useResendInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string
      data?: ResendInvitationRequest
    }) =>
      fetchApi<InvitationDTO>(`/api/v2/invitations/${id}/resend`, {
        method: 'POST',
        body: JSON.stringify(data || {}),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all() })
    },
  })
}

/**
 * Cancel an invitation
 */
export function useCancelInvitation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) =>
      fetchApi<void>(`/api/v2/invitations/${id}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.all() })
    },
  })
}

// Re-export DTO types for convenience
export type { InvitationDTO, InvitationSummaryDTO }
