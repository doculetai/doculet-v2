/**
 * Get User Documents Query
 *
 * Retrieves a paginated list of documents for a user.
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
 * Query to get user's documents
 */
export class GetUserDocumentsQuery extends BaseQuery<PaginatedResult<DocumentSummaryDTO>> {
  readonly queryType = 'document.getUserDocuments'

  constructor(
    readonly userId: string,
    readonly options?: {
      status?: DocumentStatusType | DocumentStatusType[]
      documentType?: DocumentTypeValue | DocumentTypeValue[]
      hasVerification?: boolean
      hasCertificate?: boolean
      createdAfter?: Date
      createdBefore?: Date
      sortField?: 'createdAt' | 'updatedAt' | 'name' | 'status'
      sortDirection?: 'asc' | 'desc'
      page?: number
      limit?: number
    },
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserDocumentsQuery
 */
export class GetUserDocumentsHandler
  implements IQueryHandler<GetUserDocumentsQuery, PaginatedResult<DocumentSummaryDTO>>
{
  readonly handlesQuery = 'document.getUserDocuments'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetUserDocumentsQuery
  ): Promise<Result<PaginatedResult<DocumentSummaryDTO>, ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId || query.userId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Build filter options
    const filters: DocumentFilterOptions = {
      userId: query.userId,
      status: query.options?.status,
      documentType: query.options?.documentType,
      hasVerification: query.options?.hasVerification,
      hasCertificate: query.options?.hasCertificate,
      createdAfter: query.options?.createdAfter,
      createdBefore: query.options?.createdBefore,
    }

    // 3. Build sort options
    const sort: DocumentSortOptions | undefined = query.options?.sortField
      ? {
          field: query.options.sortField,
          direction: query.options.sortDirection ?? 'desc',
        }
      : undefined

    // 4. Execute query
    const result = await this.repository.findByUserId(query.userId, {
      filters,
      sort,
      page: query.options?.page ?? 1,
      limit: query.options?.limit ?? 20,
    })

    // 5. Map to DTOs
    const items = result.documents.map(mapDocumentToSummary)

    return Result.ok({
      items,
      total: result.total,
      hasMore: result.hasMore,
    })
  }
}
