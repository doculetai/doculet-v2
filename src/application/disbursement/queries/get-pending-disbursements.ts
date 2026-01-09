/**
 * Get Pending Disbursements Query
 *
 * Retrieves pending disbursements for a sponsor or recipient.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type {
  IDisbursementRepository,
  PaginatedDisbursements,
} from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Query to get pending disbursements
 */
export class GetPendingDisbursementsQuery extends BaseQuery<PaginatedDisbursements> {
  readonly queryType = 'disbursement.getPending'

  constructor(
    readonly sponsorId?: string,
    readonly recipientId?: string,
    readonly page: number = 1,
    readonly limit: number = 20
  ) {
    super()
  }
}

/**
 * Handler for GetPendingDisbursementsQuery
 */
export class GetPendingDisbursementsHandler
  implements IQueryHandler<GetPendingDisbursementsQuery, PaginatedDisbursements>
{
  readonly handlesQuery = 'disbursement.getPending'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    query: GetPendingDisbursementsQuery
  ): Promise<Result<PaginatedDisbursements, ApplicationError>> {
    // Validate that at least one filter is provided
    if (!query.sponsorId && !query.recipientId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Either sponsorId or recipientId must be provided'
        )
      )
    }

    // Use repository query methods (they return DTOs)
    if (query.sponsorId) {
      const result = await this.disbursementRepository.findBySponsorId(query.sponsorId, {
        filters: { status: 'pending' },
        page: query.page,
        limit: query.limit,
      })
      return result
    }

    if (query.recipientId) {
      const result = await this.disbursementRepository.findByRecipientId(query.recipientId, {
        filters: { status: 'pending' },
        page: query.page,
        limit: query.limit,
      })
      return result
    }

    // This should never happen due to validation above
    return Result.fail(
      new ApplicationError(
        AppErrorCodes.APP_VALIDATION_ERROR,
        'Either sponsorId or recipientId must be provided'
      )
    )
  }
}
