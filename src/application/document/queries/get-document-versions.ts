/**
 * Get Document Versions Query
 *
 * Retrieves all versions of a document.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentVersionDTO } from '../dto'
import { mapVersionToDTO } from './mappers'

/**
 * Query to get document versions
 */
export class GetDocumentVersionsQuery extends BaseQuery<DocumentVersionDTO[]> {
  readonly queryType = 'document.getDocumentVersions'

  constructor(
    readonly documentId: string,
    readonly requestingUserId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetDocumentVersionsQuery
 */
export class GetDocumentVersionsHandler
  implements IQueryHandler<GetDocumentVersionsQuery, DocumentVersionDTO[]>
{
  readonly handlesQuery = 'document.getDocumentVersions'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetDocumentVersionsQuery
  ): Promise<Result<DocumentVersionDTO[], ApplicationError>> {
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

    // 4. Map versions to DTOs (sorted by version number descending)
    const versions = [...document.versions]
      .sort((a, b) => b.versionNumber - a.versionNumber)
      .map(mapVersionToDTO)

    return Result.ok(versions)
  }
}
