/**
 * Get Credit History Query
 *
 * Retrieves credit history for a user with optional filters.
 */

import { BaseQuery, type IQueryHandler, type PaginationOptions, type PaginatedResult } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { CreditDTO } from '../dto'
import { mapCreditToDTO } from './credit-mappers'

/**
 * Query options
 */
export interface GetCreditHistoryOptions extends PaginationOptions {
  status?: 'pending' | 'active' | 'expired' | 'used'
  source?: 'purchase' | 'subscription' | 'referral' | 'bonus'
}

/**
 * Query to get credit history
 */
export class GetCreditHistoryQuery extends BaseQuery<PaginatedResult<CreditDTO>> {
  readonly queryType = 'credit.getHistory'

  constructor(
    readonly userId: string,
    readonly options?: GetCreditHistoryOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCreditHistoryQuery
 */
export class GetCreditHistoryHandler
  implements IQueryHandler<GetCreditHistoryQuery, PaginatedResult<CreditDTO>>
{
  readonly handlesQuery = 'credit.getHistory'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    query: GetCreditHistoryQuery
  ): Promise<Result<PaginatedResult<CreditDTO>, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(query.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }
    const userId = userIdResult.value

    // 2. Load credits
    const creditsResult = await this.repository.findByUserId(userId)
    if (!Result.isOk(creditsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to load credits: ${creditsResult.error.message}`
        )
      )
    }

    let credits = creditsResult.value

    // 3. Apply filters
    const options = query.options
    if (options?.status) {
      credits = credits.filter(c => c.status.value === options.status)
    }

    if (options?.source) {
      credits = credits.filter(c => c.source.value === options.source)
    }

    // 4. Sort by purchased date (newest first)
    credits.sort((a, b) => b.purchasedAt.getTime() - a.purchasedAt.getTime())

    // 5. Apply pagination
    const limit = query.options?.limit ?? 50
    const offset = query.options?.offset ?? 0
    const total = credits.length
    const paginatedCredits = credits.slice(offset, offset + limit)

    // 6. Map to DTOs
    const items = paginatedCredits.map(mapCreditToDTO)

    return Result.ok({
      items,
      total,
      hasMore: offset + limit < total,
    })
  }
}

