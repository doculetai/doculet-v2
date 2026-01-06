/**
 * Mark Queued Command
 *
 * Marks a notification as queued for processing.
 * Called when the notification is picked up by the queue processor.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark a notification as queued
 */
export class MarkQueuedCommand extends BaseCommand<void> {
  readonly commandType = 'notification.markQueued'

  constructor(
    readonly notificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkQueuedCommand
 */
export class MarkQueuedHandler
  implements ICommandHandler<MarkQueuedCommand, void>
{
  readonly handlesCommand = 'notification.markQueued'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkQueuedCommand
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

    // 3. Mark as queued (domain operation)
    const queueResult = notification.markQueued()
    if (!Result.isOk(queueResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark notification as queued: ${queueResult.error.message}`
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
