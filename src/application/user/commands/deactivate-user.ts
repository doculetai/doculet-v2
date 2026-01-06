/**
 * Deactivate User Command
 *
 * Deactivates a user account (user-initiated).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to deactivate a user
 */
export class DeactivateUserCommand extends BaseCommand<void> {
  readonly commandType = 'user.deactivateUser'

  constructor(
    readonly userId: string,
    readonly reason?: string,
    readonly feedbackCategory?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeactivateUserCommand
 */
export class DeactivateUserHandler implements ICommandHandler<DeactivateUserCommand, void> {
  readonly handlesCommand = 'user.deactivateUser'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: DeactivateUserCommand): Promise<Result<void, ApplicationError>> {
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

    // 3. Validate feedback category if provided
    if (command.feedbackCategory) {
      const validCategories = [
        'not_needed',
        'too_expensive',
        'found_alternative',
        'too_complicated',
        'privacy_concerns',
        'other',
      ]
      if (!validCategories.includes(command.feedbackCategory)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'Invalid feedback category'
          )
        )
      }
    }

    // 4. Deactivate user (domain operation)
    const deactivateResult = user.deactivate(command.reason, command.feedbackCategory)
    if (!Result.isOk(deactivateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          deactivateResult.error.message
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
