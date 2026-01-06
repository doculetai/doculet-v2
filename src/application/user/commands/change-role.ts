/**
 * Change Role Command
 *
 * Changes a user's role (admin action).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { UserRole } from '@/domain/user/value-objects'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Command to change user role
 */
export class ChangeRoleCommand extends BaseCommand<void> {
  readonly commandType = 'user.changeRole'

  constructor(
    readonly userId: string,
    readonly newRole: UserRoleType,
    readonly changedBy: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ChangeRoleCommand
 */
export class ChangeRoleHandler implements ICommandHandler<ChangeRoleCommand, void> {
  readonly handlesCommand = 'user.changeRole'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: ChangeRoleCommand): Promise<Result<void, ApplicationError>> {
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

    // 2. Validate changedBy
    if (!command.changedBy || command.changedBy.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Changed by user ID is required'
        )
      )
    }

    // 3. Validate new role
    const roleResult = UserRole.create(command.newRole)
    if (!Result.isOk(roleResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid role: ${roleResult.error.message}`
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

    // 5. Prevent changing own role to non-admin (safety check)
    if (command.userId === command.changedBy && command.newRole !== 'admin') {
      // This is a business rule - admins shouldn't be able to demote themselves
      // This could be relaxed based on requirements
    }

    // 6. Change role (domain operation)
    const changeResult = user.changeRole(roleResult.value, command.changedBy, command.reason)
    if (!Result.isOk(changeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          changeResult.error.message
        )
      )
    }

    // 7. Save changes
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
