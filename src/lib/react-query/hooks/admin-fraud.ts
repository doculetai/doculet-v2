'use client'

/**
 * Admin Fraud Queue Hooks
 *
 * React Query hooks for admin fraud detection queue operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

// ============================================================================
// Types
// ============================================================================

export interface AdminFraudFilters {
  type?: 'document' | 'verification' | 'all'
  riskLevel?: 'low' | 'medium' | 'high' | 'critical' | 'all'
  status?: string
  search?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt' | 'riskLevel'
  sortOrder?: 'asc' | 'desc'
}

export interface FraudSignal {
  id: string
  type: string
  score: number
  description: string
  timestamp: string
}

export interface FraudQueueItem {
  id: string
  type: 'verification' | 'document'
  userId: string
  userName: string | null
  userEmail: string | null
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
  fraudFlags: Record<string, unknown> | null
  status: string
  documentId?: string | null
  documentType?: string | null
  documentName?: string | null
  verificationId?: string | null
  verificationTier?: string | null
  createdAt: string
  updatedAt: string
}

export interface AdminFraudListResponse {
  items: FraudQueueItem[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminFraudKeys = {
  all: ['admin', 'fraud'] as const,
  queue: () => [...adminFraudKeys.all, 'queue'] as const,
  list: (filters?: AdminFraudFilters) =>
    [...adminFraudKeys.queue(), filters] as const,
  item: (id: string) => [...adminFraudKeys.all, 'item', id] as const,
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

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'An error occurred' }))
    throw new Error(error.message || error.error || 'An error occurred')
  }

  const data = await response.json()
  return data.data ?? data
}

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Fetch fraud queue (admin only)
 */
export function useAdminFraudQueue(filters?: AdminFraudFilters) {
  return useQuery<AdminFraudListResponse>({
    queryKey: adminFraudKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()

      if (filters?.type && filters.type !== 'all') {
        params.append('type', filters.type)
      }
      if (filters?.riskLevel && filters.riskLevel !== 'all') {
        params.append('riskLevel', filters.riskLevel)
      }
      if (filters?.page) params.append('page', filters.page.toString())
      if (filters?.limit) params.append('limit', filters.limit.toString())
      if (filters?.sortBy) params.append('sortBy', filters.sortBy)
      if (filters?.sortOrder) params.append('sortOrder', filters.sortOrder)

      const url = `/api/v2/admin/fraud-queue${params.toString() ? `?${params.toString()}` : ''}`
      return fetchApi<AdminFraudListResponse>(url)
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Review a fraud item (approve, reject, or escalate)
 */
export function useReviewFraudItem() {
  const queryClient = useQueryClient()

  return useMutation<
    FraudQueueItem,
    Error,
    { id: string; action: 'approve' | 'reject' | 'escalate'; notes?: string }
  >({
    mutationFn: async ({ id, action, notes }) => {
      return fetchApi<FraudQueueItem>(`/api/v2/admin/fraud-queue/${id}/review`, {
        method: 'POST',
        body: JSON.stringify({ action, notes }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminFraudKeys.all })
    },
  })
}

/**
 * Batch review fraud items
 */
export function useBatchReviewFraud() {
  const queryClient = useQueryClient()

  return useMutation<
    { processed: number; failed: number },
    Error,
    { ids: string[]; action: 'approve' | 'reject' | 'escalate' }
  >({
    mutationFn: async ({ ids, action }) => {
      return fetchApi<{ processed: number; failed: number }>(`/api/v2/admin/fraud-queue/batch-review`, {
        method: 'POST',
        body: JSON.stringify({ ids, action }),
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminFraudKeys.all })
    },
  })
}

