/**
 * Get User Profile Query
 *
 * Retrieves only profile information for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { UserProfileDTO } from '../dto'
import { mapProfileToDTO } from './mappers'

/**
 * Query to get user profile
 */
export class GetUserProfileQuery extends BaseQuery<UserProfileDTO> {
  readonly queryType = 'user.getProfile'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserProfileQuery
 */
export class GetUserProfileHandler implements IQueryHandler<GetUserProfileQuery, UserProfileDTO> {
  readonly handlesQuery = 'user.getProfile'

  constructor(private readonly repository: IUserRepository) {}

  async execute(query: GetUserProfileQuery): Promise<Result<UserProfileDTO, ApplicationError>> {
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

    // 3. Map to profile DTO and return
    return Result.ok(mapProfileToDTO(userResult.value))
  }
}
