'use client'

/**
 * Support API Hooks
 *
 * React Query hooks for support ticket operations.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types (API-specific)
// ============================================================================

export type SupportTicketStatusType = 'open' | 'in_progress' | 'resolved' | 'closed'

export interface SupportTicketDTO {
  id: string
  subject: string
  category: string
  message: string
  priority?: string
  status: SupportTicketStatusType
  userId: string
  assignedTo?: string
  response?: string
  respondedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateSupportTicketRequest {
  subject: string
  category: string
  message: string
  priority?: string
}

export interface SupportTicketListResponse {
  items: SupportTicketDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const supportKeys = {
  all: () => ['support'] as const,
  tickets: () => ['support', 'tickets'] as const,
  ticket: (id: string) => ['support', 'ticket', id] as const,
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
 * Fetch user's support tickets
 */
export function useSupportTickets(page: number = 1, limit: number = 10) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  return useQuery({
    queryKey: supportKeys.tickets(),
    queryFn: () =>
      fetchApi<SupportTicketListResponse>(
        `/api/v2/support/tickets?${params.toString()}`
      ),
  })
}

/**
 * Fetch a single support ticket by ID
 */
export function useSupportTicket(ticketId: string) {
  return useQuery({
    queryKey: supportKeys.ticket(ticketId),
    queryFn: () =>
      fetchApi<SupportTicketDTO>(`/api/v2/support/tickets/${ticketId}`),
    enabled: !!ticketId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Submit a new support ticket
 */
export function useSubmitSupportTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: CreateSupportTicketRequest) =>
      fetchApi<SupportTicketDTO>('/api/v2/support/tickets', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: supportKeys.tickets() })
    },
  })
}

/**
 * Reply to a support ticket
 */
export function useReplyToTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { ticketId: string; message: string }) =>
      fetchApi<SupportTicketDTO>(`/api/v2/support/tickets/${data.ticketId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: data.message }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: supportKeys.ticket(variables.ticketId),
      })
      queryClient.invalidateQueries({ queryKey: supportKeys.tickets() })
    },
  })
}

/**
 * Close a support ticket
 */
export function useCloseTicket() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (ticketId: string) =>
      fetchApi<SupportTicketDTO>(`/api/v2/support/tickets/${ticketId}/close`, {
        method: 'POST',
      }),
    onSuccess: (_data, ticketId) => {
      queryClient.invalidateQueries({
        queryKey: supportKeys.ticket(ticketId),
      })
      queryClient.invalidateQueries({ queryKey: supportKeys.tickets() })
    },
  })
}
