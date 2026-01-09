/**
 * Suspend User Command
 *
 * Suspends a user account (admin action).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to suspend a user
 */
export class SuspendUserCommand extends BaseCommand<void> {
  readonly commandType = 'user.suspendUser'

  constructor(
    readonly userId: string,
    readonly suspendedBy: string,
    readonly reason: string,
    readonly suspendedUntil?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SuspendUserCommand
 */
export class SuspendUserHandler implements ICommandHandler<SuspendUserCommand, void> {
  readonly handlesCommand = 'user.suspendUser'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: SuspendUserCommand): Promise<Result<void, ApplicationError>> {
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

    // 2. Validate suspendedBy
    if (!command.suspendedBy || command.suspendedBy.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Suspended by user ID is required'
        )
      )
    }

    // 3. Validate reason
    if (!command.reason || command.reason.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Suspension reason is required'
        )
      )
    }

    // 4. Load the user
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

    // 5. Suspend user (domain operation)
    const suspendResult = user.suspend(
      command.suspendedBy,
      command.reason,
      command.suspendedUntil
    )
    if (!Result.isOk(suspendResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          suspendResult.error.message
        )
      )
    }

    // 6. Save changes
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

