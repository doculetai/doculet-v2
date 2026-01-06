/**
 * Delete Notification Command
 *
 * Soft deletes a notification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to delete a notification
 */
export class DeleteNotificationCommand extends BaseCommand<void> {
  readonly commandType = 'notification.delete'

  constructor(
    readonly notificationId: string,
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeleteNotificationCommand
 */
export class DeleteNotificationHandler
  implements ICommandHandler<DeleteNotificationCommand, void>
{
  readonly handlesCommand = 'notification.delete'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: DeleteNotificationCommand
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
          'You can only delete your own notifications'
        )
      )
    }

    // 4. Delete the notification
    const deleteResult = notification.delete(command.userId)
    if (!Result.isOk(deleteResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          deleteResult.error.message
        )
      )
    }

    // 5. Persist deletion
    const persistResult = await this.repository.delete(notificationId)
    if (!Result.isOk(persistResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          persistResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
