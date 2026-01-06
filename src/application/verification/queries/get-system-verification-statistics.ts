/**
 * Get System Verification Statistics Query
 *
 * Retrieves system-wide verification statistics (admin functionality).
 * Uses the existing GetVerificationStatisticsQuery without userId filter.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * System-wide verification statistics DTO (simplified for admin stats)
 */
export interface SystemVerificationStatisticsDTO {
  total: number
  pending: number
  completed: number
  failed: number
}

/**
 * Query to get system-wide verification statistics
 */
export class GetSystemVerificationStatisticsQuery extends BaseQuery<SystemVerificationStatisticsDTO> {
  readonly queryType = 'verification.getSystemStatistics'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetSystemVerificationStatisticsQuery
 */
export class GetSystemVerificationStatisticsHandler
  implements IQueryHandler<GetSystemVerificationStatisticsQuery, SystemVerificationStatisticsDTO>
{
  readonly handlesQuery = 'verification.getSystemStatistics'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    _query: GetSystemVerificationStatisticsQuery
  ): Promise<Result<SystemVerificationStatisticsDTO, ApplicationError>> {
    try {
      // Get statistics without userId filter (system-wide)
      const stats = await this.repository.getStatistics({})

      const dto: SystemVerificationStatisticsDTO = {
        total: stats.total,
        pending: stats.pending,
        completed: stats.verified, // verified = completed
        failed: stats.rejected, // rejected = failed
      }

      return Result.ok(dto)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          error instanceof Error ? error.message : 'Failed to get verification statistics'
        )
      )
    }
  }
}

