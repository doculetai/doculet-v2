/**
 * Mark As Unread Command
 *
 * Marks an in-app notification as unread.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark a notification as unread
 */
export class MarkAsUnreadCommand extends BaseCommand<void> {
  readonly commandType = 'notification.markAsUnread'

  constructor(
    readonly notificationId: string,
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkAsUnreadCommand
 */
export class MarkAsUnreadHandler
  implements ICommandHandler<MarkAsUnreadCommand, void>
{
  readonly handlesCommand = 'notification.markAsUnread'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkAsUnreadCommand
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
    const notificationId = NotificationId.fromString(command.notificationId)

    // 2. Get the notification
    const notification = await this.repository.findById(notificationId)
    if (!notification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Notification not found'
        )
      )
    }

    // 3. Verify ownership
    if (notification.userId !== command.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You can only mark your own notifications as unread'
        )
      )
    }

    // 4. Mark as unread
    const markResult = notification.markAsUnread()
    if (!Result.isOk(markResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          markResult.error.message
        )
      )
    }

    // 5. Save changes
    const saveResult = await this.repository.update(notification)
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

