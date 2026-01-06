/**
 * Activate User Command
 *
 * Activates a user account (reactivates after suspension or deactivation).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to activate a user
 */
export class ActivateUserCommand extends BaseCommand<void> {
  readonly commandType = 'user.activateUser'

  constructor(
    readonly userId: string,
    readonly activatedBy: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ActivateUserCommand
 */
export class ActivateUserHandler implements ICommandHandler<ActivateUserCommand, void> {
  readonly handlesCommand = 'user.activateUser'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: ActivateUserCommand): Promise<Result<void, ApplicationError>> {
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

    // 2. Validate activatedBy
    if (!command.activatedBy || command.activatedBy.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Activated by user ID is required'
        )
      )
    }

    // 3. Load the user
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

    // 4. Reactivate user (domain operation)
    const reactivateResult = user.reactivate(command.activatedBy, command.reason)
    if (!Result.isOk(reactivateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          reactivateResult.error.message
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
