/**
 * Get All Documents Query (Admin)
 *
 * Retrieves all documents across the platform (admin functionality).
 * Uses Supabase client directly to bypass user-scoped repository methods.
 */

import { BaseQuery, type IQueryHandler, type PaginatedResult } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { DocumentSummaryDTO } from '../dto'
import type { SupabaseClient } from '@supabase/supabase-js'
// import { mapDocumentToSummary } from './mappers'
// import { DocumentMapper } from '../../infrastructure/persistence/mappers/document-mapper'
// import type { DocumentPersistenceData } from '../../infrastructure/persistence/mappers/document-mapper'

/**
 * Filter options for admin document listing
 */
export interface GetAllDocumentsFilters {
  userId?: string
  status?: DocumentStatusType | DocumentStatusType[]
  documentType?: DocumentTypeValue | DocumentTypeValue[]
  search?: string
  createdAfter?: Date | string
  createdBefore?: Date | string
}

/**
 * Sort options
 */
export interface GetAllDocumentsSortOptions {
  field: 'createdAt' | 'updatedAt' | 'name' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Query to get all documents (admin)
 */
export class GetAllDocumentsQuery extends BaseQuery<PaginatedResult<DocumentSummaryDTO>> {
  readonly queryType = 'document.getAllDocuments'

  constructor(
    readonly filters?: GetAllDocumentsFilters,
    readonly sort?: GetAllDocumentsSortOptions,
    readonly pagination?: { page: number; limit: number },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAllDocumentsQuery
 */
export class GetAllDocumentsHandler
  implements IQueryHandler<GetAllDocumentsQuery, PaginatedResult<DocumentSummaryDTO>>
{
  readonly handlesQuery = 'document.getAllDocuments'

  constructor(private readonly supabase: SupabaseClient) {}

  async execute(
    query: GetAllDocumentsQuery
  ): Promise<Result<PaginatedResult<DocumentSummaryDTO>, ApplicationError>> {
    try {
      const page = query.pagination?.page ?? 1
      const limit = query.pagination?.limit ?? 20
      const offset = (page - 1) * limit

      // Query documents (admin view - all documents)
      let builder = this.supabase.from('documents').select('*', { count: 'exact' })

      // Apply filters
      if (query.filters) {
        if (query.filters.userId) {
          builder = builder.eq('user_id', query.filters.userId)
        }
        if (query.filters.status) {
          if (Array.isArray(query.filters.status)) {
            builder = builder.in('status', query.filters.status)
          } else {
            builder = builder.eq('status', query.filters.status)
          }
        }
        if (query.filters.documentType) {
          if (Array.isArray(query.filters.documentType)) {
            builder = builder.in('document_type', query.filters.documentType)
          } else {
            builder = builder.eq('document_type', query.filters.documentType)
          }
        }
        if (query.filters.createdAfter) {
          const date =
            typeof query.filters.createdAfter === 'string'
              ? new Date(query.filters.createdAfter)
              : query.filters.createdAfter
          builder = builder.gte('created_at', date.toISOString())
        }
        if (query.filters.createdBefore) {
          const date =
            typeof query.filters.createdBefore === 'string'
              ? new Date(query.filters.createdBefore)
              : query.filters.createdBefore
          builder = builder.lte('created_at', date.toISOString())
        }
        // Search by name (if we have a name field or need to search in metadata)
        // For now, we'll skip search as it requires more complex querying
      }

      // Apply sorting
      const sortField = query.sort?.field ?? 'createdAt'
      const sortColumn = this.mapSortField(sortField)
      const sortDirection = query.sort?.direction ?? 'desc'
      builder = builder.order(sortColumn, { ascending: sortDirection === 'asc' })

      // Apply pagination
      builder = builder.range(offset, offset + limit - 1)

      const { data, count, error } = await builder

      if (error) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.PERSISTENCE_ERROR,
            `Failed to fetch documents: ${error.message}`
          )
        )
      }

      // Map to summary DTOs directly from persistence data
      // For list view, we don't need full domain mapping
      interface DocumentRow {
        id: string
        type: string
        status: string | null
        name: string | null
        file_size: number | null
        file_type: string | null
        verification_id: string | null
        certificate_id: string | null
        created_at: string
      }
      const documents = (data ?? []) as DocumentRow[]
      const items: DocumentSummaryDTO[] = documents
        .map((doc) => {
          try {
            // Extract basic info for summary DTO
            // We need to get the current version info - for now, use the document row data
            // In a full implementation, we'd join with document_versions table
            // Get user info from joined profile
            // const profile = (doc as any).profiles
            // const userName = profile
            //   ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || profile.email
            //   : 'Unknown User'

            return {
              id: doc.id,
              documentType: doc.type as DocumentTypeValue,
              status: (doc.status || 'uploaded') as DocumentStatusType,
              name: doc.name || null,
              fileName: doc.name || 'unknown',
              fileSize: doc.file_size || 0,
              mimeType: doc.file_type || 'application/octet-stream',
              hasVerification: !!doc.verification_id,
              hasCertificate: !!doc.certificate_id,
              createdAt: doc.created_at,
            } as DocumentSummaryDTO
          } catch (error) {
            // Skip invalid documents
            console.error('Failed to map document:', doc.id, error)
            return null
          }
        })
        .filter((item): item is DocumentSummaryDTO => item !== null)

      const total = count ?? 0

      return Result.ok({
        items,
        total,
        page,
        limit,
        hasMore: offset + items.length < total,
      })
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          error instanceof Error ? error.message : 'Failed to get all documents'
        )
      )
    }
  }

  private mapSortField(field: string): string {
    const map: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      name: 'name',
      status: 'status',
    }
    return map[field] ?? 'created_at'
  }
}

