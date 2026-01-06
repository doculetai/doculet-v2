/**
 * Find Duplicate Documents Query
 *
 * Finds documents that match a given file hash (for duplicate detection).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { FileHash } from '@/domain/document/value-objects/file-hash'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentSummaryDTO } from '../dto'
import { mapDocumentToSummary } from './mappers'

/**
 * Query to find duplicate documents by hash
 */
export class FindDuplicateDocumentsQuery extends BaseQuery<DocumentSummaryDTO[]> {
  readonly queryType = 'document.findDuplicateDocuments'

  constructor(
    readonly fileHash: string,
    readonly excludeDocumentId?: string, // Exclude this document from results
    readonly userId?: string, // Limit to user's documents
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FindDuplicateDocumentsQuery
 */
export class FindDuplicateDocumentsHandler
  implements IQueryHandler<FindDuplicateDocumentsQuery, DocumentSummaryDTO[]>
{
  readonly handlesQuery = 'document.findDuplicateDocuments'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: FindDuplicateDocumentsQuery
  ): Promise<Result<DocumentSummaryDTO[], ApplicationError>> {
    // 1. Validate file hash
    const hashResult = FileHash.create(query.fileHash, 'sha256')
    if (!Result.isOk(hashResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid file hash: ${hashResult.error.message}`
        )
      )
    }

    // 2. Get all documents for user (or all if admin query)
    // Note: A more efficient implementation would add a findByHash method to the repository
    if (!query.userId) {
      // Without user filter, we return empty for security
      // Admin queries should be handled separately
      return Result.ok([])
    }

    // 3. Find documents by user
    const result = await this.repository.findByUserId(query.userId, {
      limit: 100, // Limit to reasonable number
    })

    // 4. Filter by hash match
    const duplicates = result.documents.filter((doc) => {
      // Skip the excluded document
      if (query.excludeDocumentId && doc.id.value === query.excludeDocumentId) {
        return false
      }

      // Check if current version hash matches
      return doc.currentVersion.fileHash.prefixed === hashResult.value.prefixed
    })

    // 5. Map to DTOs
    const dtos = duplicates.map(mapDocumentToSummary)

    return Result.ok(dtos)
  }
}
