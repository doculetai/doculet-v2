/**
 * Get Document Statistics Query
 *
 * Retrieves document statistics for a user or admin view.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { DocumentStatusType } from '@/domain/document/value-objects/document-status'
import type { DocumentTypeValue } from '@/domain/document/value-objects/document-type'
import type { IDocumentRepository } from '@/domain/document/repositories'
import type { DocumentStatisticsDTO } from '../dto'

/**
 * Query to get document statistics
 */
export class GetDocumentStatisticsQuery extends BaseQuery<DocumentStatisticsDTO> {
  readonly queryType = 'document.getDocumentStatistics'

  constructor(
    readonly userId: string,
    readonly periodStart?: Date,
    readonly periodEnd?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetDocumentStatisticsQuery
 */
export class GetDocumentStatisticsHandler
  implements IQueryHandler<GetDocumentStatisticsQuery, DocumentStatisticsDTO>
{
  readonly handlesQuery = 'document.getDocumentStatistics'

  constructor(private readonly repository: IDocumentRepository) {}

  async execute(
    query: GetDocumentStatisticsQuery
  ): Promise<Result<DocumentStatisticsDTO, ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId || query.userId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Get stats from repository
    const stats = await this.repository.getStatsByUser(query.userId)

    // 3. Calculate period dates
    const periodEnd = query.periodEnd ?? new Date()
    const periodStart = query.periodStart ?? new Date(periodEnd.getTime() - 30 * 24 * 60 * 60 * 1000) // 30 days ago

    // 4. Build statistics DTO
    const dto: DocumentStatisticsDTO = {
      totalDocuments: stats.total,
      byStatus: stats.byStatus as Record<DocumentStatusType, number>,
      byType: stats.byType as Record<DocumentTypeValue, number>,
      verifiedDocuments: stats.verified,
      pendingDocuments: stats.pending,
      rejectedDocuments: stats.byStatus.rejected ?? 0,
      averageProcessingTimeMs: null, // Would need to calculate from audit logs

      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
    }

    return Result.ok(dto)
  }
}
