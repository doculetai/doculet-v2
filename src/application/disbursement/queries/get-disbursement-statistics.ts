/**
 * Get Disbursement Statistics Query
 *
 * Retrieves statistics for disbursements by a sponsor.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Disbursement statistics result
 */
export interface DisbursementStatistics {
  total: number
  pending: number
  approved: number
  processing: number
  completed: number
  failed: number
  totalAmountKobo: number
  completedAmountKobo: number
}

/**
 * Query to get disbursement statistics
 */
export class GetDisbursementStatisticsQuery extends BaseQuery<DisbursementStatistics> {
  readonly queryType = 'disbursement.getStatistics'

  constructor(readonly sponsorId: string) {
    super()
  }
}

/**
 * Handler for GetDisbursementStatisticsQuery
 */
export class GetDisbursementStatisticsHandler
  implements IQueryHandler<GetDisbursementStatisticsQuery, DisbursementStatistics>
{
  readonly handlesQuery = 'disbursement.getStatistics'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    query: GetDisbursementStatisticsQuery
  ): Promise<Result<DisbursementStatistics, ApplicationError>> {
    const statsResult = await this.disbursementRepository.getSponsorStats(query.sponsorId)
    
    if (!Result.isOk(statsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          statsResult.error.message
        )
      )
    }

    return Result.ok(statsResult.value)
  }
}
