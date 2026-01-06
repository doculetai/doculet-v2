'use client'

/**
 * Document API Hooks
 *
 * React Query hooks for document management operations.
 * Uses application layer DTOs for type safety.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys } from '@/interface/api/query-keys'

// Import types from application layer DTOs - NO DUPLICATE DEFINITIONS
import type {
  DocumentDTO,
  DocumentSummaryDTO,
  ExtractedDataSummaryDTO,
  ShareLinkDTO,
} from '@/application/dto'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

// ============================================================================
// Request/Response Types (API-specific, not duplicating domain)
// ============================================================================

export interface DocumentFilters {
  status?: DocumentStatusType
  type?: DocumentTypeValue
  search?: string
  dateFrom?: string
  dateTo?: string
}

export interface DocumentListResponse {
  items: DocumentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

// ============================================================================
// Query Keys
// ============================================================================

export const documentKeys = {
  all: () => [...studentKeys.all(), 'documents'] as const,
  list: (filters?: DocumentFilters) =>
    [...documentKeys.all(), 'list', filters] as const,
  detail: (id: string) => [...documentKeys.all(), 'detail', id] as const,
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
 * Fetch list of documents with optional filters
 */
export function useDocuments(
  filters?: DocumentFilters,
  page: number = 1,
  limit: number = 10
) {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.type) params.set('type', filters.type)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return useQuery({
    queryKey: studentKeys.documents.list(filters),
    queryFn: () =>
      fetchApi<DocumentListResponse>(`/api/v2/documents?${params.toString()}`),
  })
}

/**
 * Fetch a single document by ID
 */
export function useDocument(documentId: string) {
  return useQuery({
    queryKey: studentKeys.documents.detail(documentId),
    queryFn: () => fetchApi<DocumentDTO>(`/api/v2/documents/${documentId}`),
    enabled: !!documentId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Upload a new document
 */
export function useUploadDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch('/api/v2/documents', {
        method: 'POST',
        body: formData, // Don't set Content-Type for FormData
      })

      const data = await response.json()

      if (!data.success) {
        throw new Error(data.error?.message || 'Upload failed')
      }

      return data.data as DocumentDTO
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Analyze a document (trigger AI analysis)
 */
export function useAnalyzeDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (documentId: string) =>
      fetchApi<ExtractedDataSummaryDTO>(
        `/api/v2/documents/${documentId}/analyze`,
        { method: 'POST' }
      ),
    onSuccess: (_data, documentId) => {
      queryClient.invalidateQueries({
        queryKey: studentKeys.documents.detail(documentId),
      })
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Delete a document
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (documentId: string) =>
      fetchApi<void>(`/api/v2/documents/${documentId}`, {
        method: 'DELETE',
      }),
    // Optimistic update: remove document from cache immediately
    onMutate: async (documentId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: studentKeys.documents.all() })

      // Snapshot previous values
      const previousDocuments = queryClient.getQueriesData({
        queryKey: studentKeys.documents.all(),
      })

      // Optimistically remove from all document lists
      queryClient.setQueriesData<DocumentListResponse>(
        { queryKey: studentKeys.documents.all() },
        (old) => {
          if (!old) return old
          return {
            ...old,
            items: old.items.filter((doc) => doc.id !== documentId),
            total: Math.max(0, old.total - 1),
          }
        }
      )

      // Remove detail query
      queryClient.removeQueries({
        queryKey: studentKeys.documents.detail(documentId),
      })

      return { previousDocuments }
    },
    onError: (_error, _documentId, context) => {
      // Rollback on error
      if (context?.previousDocuments) {
        context.previousDocuments.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data)
        })
      }
    },
    onSuccess: () => {
      // Final invalidation to ensure consistency
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Create a share link for a document
 */
export function useCreateShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      documentId: string
      expiresIn?: number
      maxViews?: number
      password?: string
    }) =>
      fetchApi<ShareLinkDTO>(`/api/v2/documents/${data.documentId}/share`, {
        method: 'POST',
        body: JSON.stringify({
          expiresIn: data.expiresIn,
          maxViews: data.maxViews,
          password: data.password,
        }),
      }),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: studentKeys.documents.detail(variables.documentId),
      })
      queryClient.invalidateQueries({ queryKey: studentKeys.shareLinks.all() })
    },
  })
}

/**
 * Revoke a share link
 */
export function useRevokeShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { documentId: string; token: string }) =>
      fetchApi<void>(`/api/v2/documents/${data.documentId}/share/${data.token}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.shareLinks.all() })
    },
  })
}
