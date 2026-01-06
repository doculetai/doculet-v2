/**
 * Search Documents Query
 *
 * Searches documents by type, status, date range, and text.
 */

import { BaseQuery, type IQueryHandler, type PaginatedResult } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { IDocumentRepository, DocumentFilterOptions, DocumentSortOptions } from '@/domain/document/repositories'
import type { DocumentSummaryDTO } from '../dto'
import { mapDocumentToSummary } from './mappers'

/**
 * Search criteria for documents
 */
export interface DocumentSearchCriteria {
  /** Search by document type(s) */
  documentType?: DocumentTypeValue | DocumentTypeValue[]
  /** Search by status(es) */
  status?: DocumentStatusType | DocumentStatusType[]
  /** Documents created after this date */
  createdAfter?: Date | string
  /** Documents created before this date */
  createdBefore?: Date | string
  /** Filter by verification status */
  hasVerification?: boolean
  /** Filter by certificate status */
  hasCertificate?: boolean
  /** Text search in document name */
  searchText?: string
}

/**
 * Sort options for search results
 */
export interface DocumentSearchSort {
  field: 'createdAt' | 'updatedAt' | 'name' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Query to search documents
 */
export class SearchDocumentsQuery extends BaseQuery<PaginatedResult<DocumentSummaryDTO>> {
  readonly queryType = 'document.searchDocuments'

  constructor(
    readonly userId: string,
    readonly criteria?: DocumentSearchCriteria,
    readonly sort?: DocumentSearchSort,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SearchDocumentsQuery
 */
export class SearchDocumentsHandler
  implements IQueryHandler<SearchDocumentsQuery, PaginatedResult<DocumentSummaryDTO>>
{
  readonly handlesQuery = 'document.searchDocuments'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: SearchDocumentsQuery
  ): Promise<Result<PaginatedResult<DocumentSummaryDTO>, ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId || query.userId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required for document search'
        )
      )
    }

    // 2. Build filter options from search criteria
    const filters: DocumentFilterOptions = {
      userId: query.userId,
    }

    if (query.criteria) {
      filters.documentType = query.criteria.documentType
      filters.status = query.criteria.status
      filters.hasVerification = query.criteria.hasVerification
      filters.hasCertificate = query.criteria.hasCertificate

      // Handle date filters - convert strings to Date objects
      if (query.criteria.createdAfter) {
        filters.createdAfter =
          typeof query.criteria.createdAfter === 'string'
            ? new Date(query.criteria.createdAfter)
            : query.criteria.createdAfter
      }

      if (query.criteria.createdBefore) {
        filters.createdBefore =
          typeof query.criteria.createdBefore === 'string'
            ? new Date(query.criteria.createdBefore)
            : query.criteria.createdBefore
      }
    }

    // 3. Build sort options
    const sort: DocumentSortOptions | undefined = query.sort
      ? {
          field: query.sort.field,
          direction: query.sort.direction,
        }
      : {
          field: 'createdAt',
          direction: 'desc',
        }

    // 4. Execute search query
    const result = await this.repository.findByUserId(query.userId, {
      filters,
      sort,
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    })

    // 5. Map to DTOs
    const items = result.documents.map(mapDocumentToSummary)

    // 6. Return paginated result
    return Result.ok({
      items,
      total: result.total,
      hasMore: result.hasMore,
    })
  }
}
