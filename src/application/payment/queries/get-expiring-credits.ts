/**
 * Get Expiring Credits Query
 *
 * Retrieves credits that will expire within a specified number of days.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { CreditDTO } from '../dto'
import { mapCreditToDTO } from './credit-mappers'

/**
 * Query to get expiring credits
 */
export class GetExpiringCreditsQuery extends BaseQuery<CreditDTO[]> {
  readonly queryType = 'credit.getExpiring'

  constructor(
    readonly userId: string,
    readonly daysBeforeExpiry: number = 7,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetExpiringCreditsQuery
 */
export class GetExpiringCreditsHandler
  implements IQueryHandler<GetExpiringCreditsQuery, CreditDTO[]>
{
  readonly handlesQuery = 'credit.getExpiring'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    query: GetExpiringCreditsQuery
  ): Promise<Result<CreditDTO[], ApplicationError>> {
    // 1. Calculate expiry date threshold
    const thresholdDate = new Date()
    thresholdDate.setDate(thresholdDate.getDate() + query.daysBeforeExpiry)

    // 2. Load expiring credits
    const creditsResult = await this.repository.findExpiringBefore(thresholdDate, query.limit ?? 100)
    if (!Result.isOk(creditsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to load expiring credits: ${creditsResult.error.message}`
        )
      )
    }

    let credits = creditsResult.value

    // 3. Filter by user if specified
    if (query.userId) {
      credits = credits.filter(c => c.userId.value === query.userId)
    }

    // 4. Map to DTOs
    const dtos = credits.map(mapCreditToDTO)

    return Result.ok(dtos)
  }
}

