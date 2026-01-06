/**
 * Get Onboarding Status Query
 *
 * Retrieves user's onboarding progress.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { OnboardingStatusDTO } from '../dto'
import { mapOnboardingToDTO } from './mappers'

/**
 * Query to get onboarding status
 */
export class GetOnboardingStatusQuery extends BaseQuery<OnboardingStatusDTO> {
  readonly queryType = 'user.getOnboardingStatus'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetOnboardingStatusQuery
 */
export class GetOnboardingStatusHandler
  implements IQueryHandler<GetOnboardingStatusQuery, OnboardingStatusDTO>
{
  readonly handlesQuery = 'user.getOnboardingStatus'

  constructor(private readonly repository: IUserRepository) {}

  async execute(
    query: GetOnboardingStatusQuery
  ): Promise<Result<OnboardingStatusDTO, ApplicationError>> {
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

    // 2. Find the user
    const userResult = await this.repository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${query.userId}`
        )
      )
    }

    // 3. Map to onboarding DTO and return
    return Result.ok(mapOnboardingToDTO(userResult.value))
  }
}
