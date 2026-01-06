/**
 * Delete User Command
 *
 * Deletes a user account (soft delete with data retention period).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'

/**
 * Default data retention period in days (GDPR compliance)
 */
const DEFAULT_DATA_RETENTION_DAYS = 30

/**
 * Command to delete a user
 */
export class DeleteUserCommand extends BaseCommand<void> {
  readonly commandType = 'user.deleteUser'

  constructor(
    readonly userId: string,
    readonly deletedBy: string,
    readonly reason?: string,
    readonly dataRetentionDays: number = DEFAULT_DATA_RETENTION_DAYS,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeleteUserCommand
 */
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand, void> {
  readonly handlesCommand = 'user.deleteUser'

  constructor(private readonly repository: IUserRepository) {}

  async execute(command: DeleteUserCommand): Promise<Result<void, ApplicationError>> {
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

    // 2. Validate deletedBy
    if (!command.deletedBy || command.deletedBy.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Deleted by user ID is required'
        )
      )
    }

    // 3. Validate data retention days
    if (command.dataRetentionDays < 0 || command.dataRetentionDays > 365) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Data retention days must be between 0 and 365'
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

    // 5. Delete user (domain operation - soft delete)
    const deleteResult = user.delete(
      command.deletedBy,
      command.reason,
      command.dataRetentionDays
    )
    if (!Result.isOk(deleteResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          deleteResult.error.message
        )
      )
    }

    // 6. Save changes (soft delete - updates status)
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
