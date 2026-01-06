/**
 * Mark Failed Command
 *
 * Marks a notification as failed with error details.
 * Called when delivery fails at the provider level.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark a notification as failed
 */
export class MarkFailedCommand extends BaseCommand<void> {
  readonly commandType = 'notification.markFailed'

  constructor(
    readonly notificationId: string,
    readonly reason: string,
    readonly errorCode?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkFailedCommand
 */
export class MarkFailedHandler
  implements ICommandHandler<MarkFailedCommand, void>
{
  readonly handlesCommand = 'notification.markFailed'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkFailedCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate notification ID
    if (!NotificationId.isValid(command.notificationId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid notification ID format'
        )
      )
    }

    // 2. Validate reason
    if (!command.reason || typeof command.reason !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Failure reason is required'
        )
      )
    }

    const notificationId = NotificationId.fromString(command.notificationId)

    // 3. Load notification
    const notification = await this.repository.findById(notificationId)
    if (!notification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Notification not found: ${command.notificationId}`
        )
      )
    }

    // 4. Mark as failed (domain operation)
    const failedResult = notification.markFailed(command.reason, command.errorCode)
    if (!Result.isOk(failedResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark notification as failed: ${failedResult.error.message}`
        )
      )
    }

    // 5. Save changes
    const updateResult = await this.repository.update(notification)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update notification: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
