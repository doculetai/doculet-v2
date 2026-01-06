/**
 * Get User Credits Query
 *
 * Retrieves all credits for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import type { CreditDTO } from '../dto'
import { mapCreditToDTO } from './credit-mappers'

/**
 * Query to get user credits
 */
export class GetUserCreditsQuery extends BaseQuery<CreditDTO[]> {
  readonly queryType = 'credit.getUserCredits'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserCreditsQuery
 */
export class GetUserCreditsHandler
  implements IQueryHandler<GetUserCreditsQuery, CreditDTO[]>
{
  readonly handlesQuery = 'credit.getUserCredits'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    query: GetUserCreditsQuery
  ): Promise<Result<CreditDTO[], ApplicationError>> {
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

    const credits = creditsResult.value

    // 3. Map to DTOs
    const dtos = credits.map(mapCreditToDTO)

    return Result.ok(dtos)
  }
}

