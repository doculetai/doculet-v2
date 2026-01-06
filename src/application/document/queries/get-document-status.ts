/**
 * Get Document Status Query
 *
 * Quick status check for a document.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentStatusDTO } from '../dto'
import { mapDocumentToStatusDTO } from './mappers'

/**
 * Query to get document status
 */
export class GetDocumentStatusQuery extends BaseQuery<DocumentStatusDTO> {
  readonly queryType = 'document.getDocumentStatus'

  constructor(
    readonly documentId: string,
    readonly requestingUserId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetDocumentStatusQuery
 */
export class GetDocumentStatusHandler
  implements IQueryHandler<GetDocumentStatusQuery, DocumentStatusDTO>
{
  readonly handlesQuery = 'document.getDocumentStatus'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetDocumentStatusQuery
  ): Promise<Result<DocumentStatusDTO, ApplicationError>> {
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

    // 4. Map to status DTO
    const dto = mapDocumentToStatusDTO(document)

    return Result.ok(dto)
  }
}
