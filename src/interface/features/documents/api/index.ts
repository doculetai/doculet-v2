/**
 * Document Feature API
 *
 * API functions for document-related operations.
 * Provides typed API calls using the centralized API client.
 */

import { apiClient } from '@/interface/api/client'
import type {
  DocumentFilters,
  DocumentListResponse,
  CreateShareLinkRequest,
  RevokeShareLinkRequest,
} from '../types'
import type {
  DocumentDTO,
  ExtractedDataSummaryDTO,
  ShareLinkDTO,
} from '@/application/dto'

// ============================================================================
// Query Functions
// ============================================================================

/**
 * Fetch list of documents with optional filters
 */
export async function fetchDocuments(
  filters?: DocumentFilters,
  page: number = 1,
  limit: number = 10
): Promise<DocumentListResponse> {
  const params = new URLSearchParams()
  params.set('page', String(page))
  params.set('limit', String(limit))

  if (filters?.status) params.set('status', filters.status)
  if (filters?.type) params.set('type', filters.type)
  if (filters?.search) params.set('search', filters.search)
  if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom)
  if (filters?.dateTo) params.set('dateTo', filters.dateTo)

  return apiClient.get<DocumentListResponse>(`/v2/documents?${params.toString()}`)
}

/**
 * Fetch a single document by ID
 */
export async function fetchDocument(documentId: string): Promise<DocumentDTO> {
  return apiClient.get<DocumentDTO>(`/v2/documents/${documentId}`)
}

// ============================================================================
// Mutation Functions
// ============================================================================

/**
 * Upload a new document
 */
export async function uploadDocument(formData: FormData): Promise<DocumentDTO> {
  return apiClient.upload<DocumentDTO>('/v2/documents', formData)
}

/**
 * Analyze a document (trigger AI analysis)
 */
export async function analyzeDocument(documentId: string): Promise<ExtractedDataSummaryDTO> {
  return apiClient.post<ExtractedDataSummaryDTO>(`/v2/documents/${documentId}/analyze`, {})
}

/**
 * Delete a document
 */
export async function deleteDocument(documentId: string): Promise<void> {
  return apiClient.delete<void>(`/v2/documents/${documentId}`)
}

/**
 * Create a share link for a document
 */
export async function createShareLink(request: CreateShareLinkRequest): Promise<ShareLinkDTO> {
  const { documentId, ...body } = request
  return apiClient.post<ShareLinkDTO>(`/v2/documents/${documentId}/share`, body)
}

/**
 * Revoke a share link
 */
export async function revokeShareLink(request: RevokeShareLinkRequest): Promise<void> {
  return apiClient.delete<void>(`/v2/documents/${request.documentId}/share/${request.token}`)
}
