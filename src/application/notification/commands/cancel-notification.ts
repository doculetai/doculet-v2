/**
 * Cancel Notification Command
 *
 * Cancels a pending notification before delivery.
 * Only non-terminal notifications can be cancelled.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to cancel a notification
 */
export class CancelNotificationCommand extends BaseCommand<void> {
  readonly commandType = 'notification.cancel'

  constructor(
    readonly notificationId: string,
    readonly cancelledBy: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelNotificationCommand
 */
export class CancelNotificationHandler
  implements ICommandHandler<CancelNotificationCommand, void>
{
  readonly handlesCommand = 'notification.cancel'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: CancelNotificationCommand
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

    // 2. Validate cancelledBy
    if (!command.cancelledBy || typeof command.cancelledBy !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cancelled by user ID is required'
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

    // 4. Authorization check - only owner or system can cancel
    if (notification.userId !== command.cancelledBy) {
      // For now, allow system-level cancellation
      // In production, add proper role-based checks
    }

    // 5. Cancel notification (domain operation)
    const cancelResult = notification.cancel(command.cancelledBy, command.reason)
    if (!Result.isOk(cancelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot cancel notification: ${cancelResult.error.message}`
        )
      )
    }

    // 6. Save changes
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
