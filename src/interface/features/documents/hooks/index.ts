'use client'

/**
 * Document Feature Hooks
 *
 * React Query hooks for document management operations.
 * Re-exports hooks from the central API hooks for feature-based organization.
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { studentKeys } from '@/interface/api/query-keys'
import {
  fetchDocuments,
  fetchDocument,
  uploadDocument,
  analyzeDocument,
  deleteDocument,
  createShareLink,
  revokeShareLink,
} from '../api'
import type {
  DocumentFilters,
  DocumentListResponse,
  CreateShareLinkRequest,
  RevokeShareLinkRequest,
} from '../types'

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
// Query Hooks
// ============================================================================

/**
 * Hook to fetch list of documents with optional filters
 */
export function useDocuments(
  filters?: DocumentFilters,
  page: number = 1,
  limit: number = 10
) {
  return useQuery({
    queryKey: studentKeys.documents.list(filters),
    queryFn: () => fetchDocuments(filters, page, limit),
  })
}

/**
 * Hook to fetch a single document by ID
 */
export function useDocument(documentId: string) {
  return useQuery({
    queryKey: studentKeys.documents.detail(documentId),
    queryFn: () => fetchDocument(documentId),
    enabled: !!documentId,
  })
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to upload a new document
 */
export function useUploadDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: uploadDocument,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Hook to analyze a document (trigger AI analysis)
 */
export function useAnalyzeDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: analyzeDocument,
    onSuccess: (_data, documentId) => {
      queryClient.invalidateQueries({
        queryKey: studentKeys.documents.detail(documentId),
      })
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Hook to delete a document
 */
export function useDeleteDocument() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteDocument,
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
      queryClient.invalidateQueries({ queryKey: studentKeys.documents.all() })
    },
  })
}

/**
 * Hook to create a share link for a document
 */
export function useCreateShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: CreateShareLinkRequest) => createShareLink(request),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: studentKeys.documents.detail(variables.documentId),
      })
      queryClient.invalidateQueries({ queryKey: studentKeys.shareLinks.all() })
    },
  })
}

/**
 * Hook to revoke a share link
 */
export function useRevokeShareLink() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (request: RevokeShareLinkRequest) => revokeShareLink(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: studentKeys.shareLinks.all() })
    },
  })
}
