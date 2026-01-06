/**
 * Get User Settings Query
 *
 * Retrieves user preferences and settings.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { UserPreferencesDTO } from '../dto'
import { mapPreferencesToDTO } from './mappers'

/**
 * Query to get user settings
 */
export class GetUserSettingsQuery extends BaseQuery<UserPreferencesDTO> {
  readonly queryType = 'user.getSettings'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserSettingsQuery
 */
export class GetUserSettingsHandler
  implements IQueryHandler<GetUserSettingsQuery, UserPreferencesDTO>
{
  readonly handlesQuery = 'user.getSettings'

  constructor(private readonly repository: IUserRepository) {}

  async execute(query: GetUserSettingsQuery): Promise<Result<UserPreferencesDTO, ApplicationError>> {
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

    // 3. Map to preferences DTO and return
    return Result.ok(mapPreferencesToDTO(userResult.value))
  }
}
