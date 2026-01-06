/**
 * Mark Delivered Command
 *
 * Marks a notification as successfully delivered.
 * Called when delivery confirmation is received from the provider.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark a notification as delivered
 */
export class MarkDeliveredCommand extends BaseCommand<void> {
  readonly commandType = 'notification.markDelivered'

  constructor(
    readonly notificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkDeliveredCommand
 */
export class MarkDeliveredHandler
  implements ICommandHandler<MarkDeliveredCommand, void>
{
  readonly handlesCommand = 'notification.markDelivered'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkDeliveredCommand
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

    // 2. Load notification
    const notification = await this.repository.findById(notificationId)
    if (!notification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Notification not found: ${command.notificationId}`
        )
      )
    }

    // 3. Mark as delivered (domain operation)
    const deliveredResult = notification.markDelivered()
    if (!Result.isOk(deliveredResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark notification as delivered: ${deliveredResult.error.message}`
        )
      )
    }

    // 4. Save changes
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
