/**
 * Get Credit Balance Query
 *
 * Retrieves the total active credit balance for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'

/**
 * Result containing credit balance
 */
export interface CreditBalanceResult {
  totalKobo: number
  totalFormatted: string
  activeCredits: number
}

/**
 * Query to get credit balance
 */
export class GetCreditBalanceQuery extends BaseQuery<CreditBalanceResult> {
  readonly queryType = 'credit.getBalance'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetCreditBalanceQuery
 */
export class GetCreditBalanceHandler
  implements IQueryHandler<GetCreditBalanceQuery, CreditBalanceResult>
{
  readonly handlesQuery = 'credit.getBalance'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    query: GetCreditBalanceQuery
  ): Promise<Result<CreditBalanceResult, ApplicationError>> {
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

    // 2. Load active credits
    const creditsResult = await this.repository.findActiveByUserId(userId)
    if (!Result.isOk(creditsResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to load credits: ${creditsResult.error.message}`
        )
      )
    }

    const credits = creditsResult.value

    // 3. Calculate total
    const totalKobo = credits.reduce((sum, credit) => {
      return sum + credit.amount.kobo
    }, 0)

    const totalFormatted = `₦${(totalKobo / 100).toLocaleString()}`

    return Result.ok({
      totalKobo,
      totalFormatted,
      activeCredits: credits.length,
    })
  }
}

