/**
 * Mark Sent Command
 *
 * Marks a notification as sent to the delivery provider.
 * Called after successfully handing off to email/SMS/push provider.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark a notification as sent
 */
export class MarkSentCommand extends BaseCommand<void> {
  readonly commandType = 'notification.markSent'

  constructor(
    readonly notificationId: string,
    readonly providerMessageId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkSentCommand
 */
export class MarkSentHandler
  implements ICommandHandler<MarkSentCommand, void>
{
  readonly handlesCommand = 'notification.markSent'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkSentCommand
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

    // 3. Mark as sent (domain operation)
    const sentResult = notification.markSent(command.providerMessageId)
    if (!Result.isOk(sentResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark notification as sent: ${sentResult.error.message}`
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
