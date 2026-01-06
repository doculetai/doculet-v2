'use client'

/**
 * Admin Document Management Hooks
 *
 * React Query hooks for admin document management operations.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { DocumentSummaryDTO } from '@/application/document/dto'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

// ============================================================================
// Types
// ============================================================================

export interface AdminDocumentListFilters {
  type?: DocumentTypeValue | 'all'
  status?: DocumentStatusType | 'all'
  userId?: string
  search?: string
  page?: number
  limit?: number
  sortBy?: 'createdAt' | 'updatedAt' | 'name' | 'status'
  sortOrder?: 'asc' | 'desc'
}

export interface AdminDocumentListResponse {
  items: DocumentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface AdminDocumentStats {
  totalDocuments: number
  verifiedDocuments: number
  pendingVerification: number
  flaggedDocuments: number
}

// ============================================================================
// Query Keys
// ============================================================================

export const adminDocumentKeys = {
  all: ['admin', 'documents'] as const,
  lists: () => [...adminDocumentKeys.all, 'list'] as const,
  list: (filters?: AdminDocumentListFilters) =>
    [...adminDocumentKeys.lists(), filters] as const,
  details: () => [...adminDocumentKeys.all, 'detail'] as const,
  detail: (id: string) => [...adminDocumentKeys.details(), id] as const,
  stats: () => [...adminDocumentKeys.all, 'stats'] as const,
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
 * Fetch list of documents (admin only)
 */
export function useAdminDocuments(filters?: AdminDocumentListFilters) {
  return useQuery<AdminDocumentListResponse>({
    queryKey: adminDocumentKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams()

      if (filters?.type && filters.type !== 'all') {
        params.append('type', filters.type)
      }
      if (filters?.status && filters.status !== 'all') {
        params.append('status', filters.status)
      }
      if (filters?.userId) {
        params.append('userId', filters.userId)
      }
      if (filters?.search) {
        params.append('search', filters.search)
      }
      if (filters?.page) {
        params.append('page', filters.page.toString())
      }
      if (filters?.limit) {
        params.append('limit', filters.limit.toString())
      }
      if (filters?.sortBy) {
        params.append('sortBy', filters.sortBy)
      }
      if (filters?.sortOrder) {
        params.append('sortOrder', filters.sortOrder)
      }

      const url = `/api/v2/admin/documents${params.toString() ? `?${params.toString()}` : ''}`
      return fetchApi<AdminDocumentListResponse>(url)
    },
    staleTime: 30 * 1000, // 30 seconds
  })
}

/**
 * Fetch document statistics (admin only)
 */
export function useAdminDocumentStats() {
  return useQuery<AdminDocumentStats>({
    queryKey: adminDocumentKeys.stats(),
    queryFn: async () => {
      const stats = await fetchApi<{
        documents: {
          total: number
          verified: number
          pendingVerification: number
          flagged: number
        }
      }>('/api/v2/admin/stats')

      return {
        totalDocuments: stats.documents.total,
        verifiedDocuments: stats.documents.verified,
        pendingVerification: stats.documents.pendingVerification,
        flaggedDocuments: stats.documents.flagged,
      }
    },
    staleTime: 60 * 1000, // 1 minute
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Verify a document
 */
export function useVerifyDocument() {
  const queryClient = useQueryClient()

  return useMutation<
    { documentId: string },
    Error,
    { documentId: string; reason?: string }
  >({
    mutationFn: async ({ documentId, reason }) => {
      return fetchApi<{ documentId: string }>(`/api/v2/documents/${documentId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ action: 'approve', reason }),
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.all })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.detail(data.documentId) })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.stats() })
    },
  })
}

/**
 * Reject a document
 */
export function useRejectDocument() {
  const queryClient = useQueryClient()

  return useMutation<
    { documentId: string },
    Error,
    { documentId: string; reason: string }
  >({
    mutationFn: async ({ documentId, reason }) => {
      return fetchApi<{ documentId: string }>(`/api/v2/documents/${documentId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ action: 'reject', reason }),
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.all })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.detail(data.documentId) })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.stats() })
    },
  })
}

/**
 * Flag a document for review
 */
export function useFlagDocument() {
  const queryClient = useQueryClient()

  return useMutation<
    { documentId: string },
    Error,
    { documentId: string; reason: string }
  >({
    mutationFn: async ({ documentId, reason }) => {
      // Note: Flagging might be a different endpoint or part of verification
      // For now, using reject endpoint with a flag reason
      return fetchApi<{ documentId: string }>(`/api/v2/documents/${documentId}/verify`, {
        method: 'POST',
        body: JSON.stringify({ action: 'reject', reason: `FLAGGED: ${reason}` }),
      })
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.all })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.detail(data.documentId) })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.stats() })
    },
  })
}

/**
 * Delete/Archive a document
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation<
    void,
    Error,
    { documentId: string }
  >({
    mutationFn: async ({ documentId }) => {
      return fetchApi<void>(`/api/v2/documents/${documentId}`, {
        method: 'DELETE',
      })
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.all })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.detail(variables.documentId) })
      queryClient.invalidateQueries({ queryKey: adminDocumentKeys.stats() })
    },
  })
}

