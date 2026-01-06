/**
 * Document Repository Interface
 *
 * Defines the contract for Document persistence operations.
 * Implementations will be provided by the infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { Document } from '../aggregates/document'
import { DocumentId } from '../value-objects/document-id'
import { type DocumentStatusType } from '../value-objects/document-status'
import { type DocumentTypeValue } from '../value-objects/document-type'
import { DocumentNotFoundError, DocumentPersistenceError } from '../errors'

// Re-export errors for backward compatibility
export { DocumentNotFoundError, DocumentPersistenceError }

/**
 * Document filter options
 */
export interface DocumentFilterOptions {
  userId?: string
  status?: DocumentStatusType | DocumentStatusType[]
  documentType?: DocumentTypeValue | DocumentTypeValue[]
  hasVerification?: boolean
  hasCertificate?: boolean
  createdAfter?: Date
  createdBefore?: Date
}

/**
 * Document sort options
 */
export interface DocumentSortOptions {
  field: 'createdAt' | 'updatedAt' | 'name' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Paginated result
 */
export interface PaginatedDocuments {
  documents: Document[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Document Repository Interface
 */
export interface IDocumentRepository {
  /**
   * Find a document by its ID
   */
  findById(id: DocumentId): Promise<Result<Document, DocumentNotFoundError>>

  /**
   * Find a document by share token
   */
  findByShareToken(token: string): Promise<Result<Document, DocumentNotFoundError>>

  /**
   * Find all documents for a user with optional filters
   */
  findByUserId(
    userId: string,
    options?: {
      filters?: DocumentFilterOptions
      sort?: DocumentSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedDocuments>

  /**
   * Batch fetch documents for multiple user IDs (optimized for N+1 prevention)
   */
  findByUserIds(
    userIds: string[],
    options?: {
      filters?: DocumentFilterOptions
      sort?: DocumentSortOptions
      limit?: number
    }
  ): Promise<Map<string, Document[]>>

  /**
   * Find documents pending verification
   */
  findPendingVerification(limit?: number): Promise<Document[]>

  /**
   * Check if a document exists
   */
  exists(id: DocumentId): Promise<boolean>

  /**
   * Check if a user owns a document
   */
  isOwner(id: DocumentId, userId: string): Promise<boolean>

  /**
   * Save a new document
   */
  save(document: Document): Promise<Result<void, DocumentPersistenceError>>

  /**
   * Update an existing document
   */
  update(document: Document): Promise<Result<void, DocumentPersistenceError>>

  /**
   * Delete a document (soft delete)
   */
  delete(id: DocumentId): Promise<Result<void, DocumentPersistenceError>>

  /**
   * Hard delete a document (permanent)
   */
  hardDelete(id: DocumentId): Promise<Result<void, DocumentPersistenceError>>

  /**
   * Count documents by user
   */
  countByUser(userId: string, filters?: DocumentFilterOptions): Promise<number>

  /**
   * Get document statistics for a user
   */
  getStatsByUser(userId: string): Promise<{
    total: number
    byStatus: Record<DocumentStatusType, number>
    byType: Record<DocumentTypeValue, number>
    verified: number
    pending: number
  }>
}
