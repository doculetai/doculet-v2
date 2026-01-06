/**
 * Document Feature Types
 *
 * Type definitions for the documents feature module.
 * Re-exports domain types and defines API-specific types.
 */

import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'

// Re-export domain DTOs
export type {
  DocumentDTO,
  DocumentSummaryDTO,
  DocumentVersionDTO,
  ExtractedDataSummaryDTO,
  DocumentStatusDTO,
  DocumentStatisticsDTO,
  ShareLinkDTO,
  ShareLinkSummaryDTO,
} from '@/application/dto'

// ============================================================================
// API Request/Response Types
// ============================================================================

/**
 * Filters for document list queries
 */
export interface DocumentFilters {
  status?: DocumentStatusType
  type?: DocumentTypeValue
  search?: string
  dateFrom?: string
  dateTo?: string
}

/**
 * Response type for paginated document list
 */
export interface DocumentListResponse {
  items: import('@/application/dto').DocumentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Request data for document upload
 */
export interface UploadDocumentRequest {
  file: File
  type: DocumentTypeValue
  description?: string
}

/**
 * Request data for creating a share link
 */
export interface CreateShareLinkRequest {
  documentId: string
  expiresIn?: number
  maxViews?: number
  password?: string
}

/**
 * Request data for revoking a share link
 */
export interface RevokeShareLinkRequest {
  documentId: string
  token: string
}
