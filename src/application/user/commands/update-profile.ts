/**
 * Update Profile Command
 *
 * Updates a user's profile information.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { UserProfile } from '@/domain/user/aggregates/user'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to update user profile
 */
export class UpdateProfileCommand extends BaseCommand<void> {
  readonly commandType = 'user.updateProfile'

  constructor(
    readonly userId: string,
    readonly updates: Partial<{
      firstName: string
      lastName: string
      dateOfBirth: Date
      nationality: string
      address: {
        street?: string
        city?: string
        state?: string
        postalCode?: string
        country?: string
      }
      avatar: string
      timezone: string
      language: string
    }>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UpdateProfileCommand
 */
export class UpdateProfileHandler implements ICommandHandler<UpdateProfileCommand, void> {
  readonly handlesCommand = 'user.updateProfile'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: UpdateProfileCommand): Promise<Result<void, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Load the user
    const userResult = await this.repository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${command.userId}`
        )
      )
    }

    const user = userResult.value

    // 3. Validate update data
    if (Object.keys(command.updates).length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No updates provided'
        )
      )
    }

    // 4. Update profile (domain operation)
    const updateResult = user.updateProfile(command.updates as Partial<UserProfile>)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          updateResult.error.message
        )
      )
    }

    // 5. Save changes
    const saveResult = await this.repository.update(user)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
