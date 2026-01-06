/**
 * Get Student Documents Query
 *
 * Retrieves all documents uploaded by a student with optional filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { DocumentsOverviewDTO, DocumentSummaryDTO } from '../dto'
import { toDocumentsOverviewDTO, toDocumentSummaryDTO } from './mappers'

/**
 * Filter options for student documents
 */
export interface GetStudentDocumentsFilters {
  status?: DocumentStatusType | DocumentStatusType[]
  documentType?: DocumentTypeValue | DocumentTypeValue[]
  hasVerification?: boolean
}

/**
 * Sort options for student documents
 */
export interface GetStudentDocumentsSort {
  field: 'createdAt' | 'updatedAt' | 'name' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Result type including both overview and paginated list
 */
export interface StudentDocumentsResult {
  overview: DocumentsOverviewDTO
  documents: DocumentSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get a student's documents
 */
export class GetStudentDocumentsQuery extends BaseQuery<StudentDocumentsResult> {
  readonly queryType = 'student.getDocuments'

  constructor(
    readonly studentId: string,
    readonly filters?: GetStudentDocumentsFilters,
    readonly sort?: GetStudentDocumentsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetStudentDocumentsQuery
 */
export class GetStudentDocumentsHandler
  implements IQueryHandler<GetStudentDocumentsQuery, StudentDocumentsResult>
{
  readonly handlesQuery = 'student.getDocuments'

  constructor(private readonly documentRepository: IDocumentRepository) {}

  async execute(
    query: GetStudentDocumentsQuery
  ): Promise<Result<StudentDocumentsResult, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Fetch documents with filters
    const result = await this.documentRepository.findByUserId(query.studentId, {
      filters: {
        status: query.filters?.status,
        documentType: query.filters?.documentType,
        hasVerification: query.filters?.hasVerification,
      },
      sort: query.sort ?? { field: 'createdAt', direction: 'desc' },
      page: query.page,
      limit: query.limit,
    })

    // 3. Map to DTOs
    const documents = result.documents.map(toDocumentSummaryDTO)
    const overview = toDocumentsOverviewDTO(result.documents)

    return Result.ok({
      overview,
      documents,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
