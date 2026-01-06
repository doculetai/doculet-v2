/**
 * Get Document Verifications Query
 *
 * Retrieves all verifications for a specific document.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { VerificationSummaryDTO } from '../dto'
import { mapVerificationToSummary } from './mappers'

/**
 * Query to get all verifications for a document
 */
export class GetDocumentVerificationsQuery extends BaseQuery<VerificationSummaryDTO[]> {
  readonly queryType = 'verification.getByDocument'

  constructor(
    readonly documentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetDocumentVerificationsQuery
 */
export class GetDocumentVerificationsHandler
  implements IQueryHandler<GetDocumentVerificationsQuery, VerificationSummaryDTO[]>
{
  readonly handlesQuery = 'verification.getByDocument'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetDocumentVerificationsQuery
  ): Promise<Result<VerificationSummaryDTO[], ApplicationError>> {
    // 1. Validate document ID
    const documentIdResult = DocumentId.create(query.documentId)
    if (!Result.isOk(documentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid document ID format'
        )
      )
    }

    // 2. Find all verifications for the document
    const verifications = await this.repository.findByDocumentId(documentIdResult.value)

    // 3. Map to DTOs and return
    const summaries = verifications.map(mapVerificationToSummary)
    return Result.ok(summaries)
  }
}
