/**
 * Get Document By ID Query
 *
 * Retrieves full details of a single document.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentDTO } from '../dto'
import { mapDocumentToDTO } from './mappers'

/**
 * Query to get a document by ID
 */
export class GetDocumentByIdQuery extends BaseQuery<DocumentDTO> {
  readonly queryType = 'document.getDocumentById'

  constructor(
    readonly documentId: string,
    readonly requestingUserId?: string, // For authorization check
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetDocumentByIdQuery
 */
export class GetDocumentByIdHandler
  implements IQueryHandler<GetDocumentByIdQuery, DocumentDTO>
{
  readonly handlesQuery = 'document.getDocumentById'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetDocumentByIdQuery
  ): Promise<Result<DocumentDTO, ApplicationError>> {
    // 1. Validate document ID
    const docIdResult = DocumentId.create(query.documentId)
    if (!Result.isOk(docIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Load document
    const documentResult = await this.repository.findById(docIdResult.value)
    if (!Result.isOk(documentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Document not found: ${query.documentId}`
        )
      )
    }
    const document = documentResult.value

    // 3. Authorization check (if requestingUserId provided)
    if (query.requestingUserId && document.userId.value !== query.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to view this document'
        )
      )
    }

    // 4. Map to DTO
    const dto = mapDocumentToDTO(document)

    return Result.ok(dto)
  }
}
