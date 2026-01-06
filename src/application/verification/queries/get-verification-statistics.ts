/**
 * Get Verification Statistics Query
 *
 * Retrieves aggregated statistics about verifications (admin functionality).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { VerificationStatisticsDTO } from '../dto'

/**
 * Time range filter for statistics
 */
export interface StatisticsTimeRange {
  from?: Date | string
  to?: Date | string
}

/**
 * Query to get verification statistics
 */
export class GetVerificationStatisticsQuery extends BaseQuery<VerificationStatisticsDTO> {
  readonly queryType = 'verification.getStatistics'

  constructor(
    readonly timeRange?: StatisticsTimeRange,
    readonly userId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetVerificationStatisticsQuery
 */
export class GetVerificationStatisticsHandler
  implements IQueryHandler<GetVerificationStatisticsQuery, VerificationStatisticsDTO>
{
  readonly handlesQuery = 'verification.getStatistics'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetVerificationStatisticsQuery
  ): Promise<Result<VerificationStatisticsDTO, ApplicationError>> {
    // 1. Validate user ID if provided
    let userId: UserId | undefined
    if (query.userId) {
      const userIdResult = UserId.create(query.userId)
      if (!Result.isOk(userIdResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Invalid user ID format'
          )
        )
      }
      userId = userIdResult.value
    }

    // 2. Parse time range
    const dateFrom = query.timeRange?.from
      ? new Date(query.timeRange.from)
      : undefined
    const dateTo = query.timeRange?.to
      ? new Date(query.timeRange.to)
      : undefined

    // 3. Get statistics from repository
    const stats = await this.repository.getStatistics({
      userId,
      dateFrom,
      dateTo,
    })

    // 4. Build DTO with time range info
    const now = new Date()
    const dto: VerificationStatisticsDTO = {
      total: stats.total,
      verified: stats.verified,
      rejected: stats.rejected,
      pending: stats.pending,
      expired: stats.expired,
      averageTrustScore: stats.averageTrustScore,
      byTier: stats.byTier,
      byRiskLevel: stats.byRiskLevel,
      fraudSignalsDetected: 0, // Will be enhanced when we add fraud signal repository
      criticalFraudCount: 0,
      periodStart: (dateFrom ?? new Date(now.getFullYear(), now.getMonth(), 1)).toISOString(),
      periodEnd: (dateTo ?? now).toISOString(),
    }

    return Result.ok(dto)
  }
}
