/**
 * Schedule Retry Command
 *
 * Schedules a failed notification for retry.
 * Uses exponential backoff based on priority settings.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to schedule a notification for retry
 */
export class ScheduleRetryCommand extends BaseCommand<void> {
  readonly commandType = 'notification.scheduleRetry'

  constructor(
    readonly notificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ScheduleRetryCommand
 */
export class ScheduleRetryHandler
  implements ICommandHandler<ScheduleRetryCommand, void>
{
  readonly handlesCommand = 'notification.scheduleRetry'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: ScheduleRetryCommand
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

    // 3. Check if can retry
    if (!notification.canRetry) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Notification cannot be retried: max attempts exceeded or not retryable'
        )
      )
    }

    // 4. Schedule retry (domain operation)
    const retryResult = notification.scheduleRetry()
    if (!Result.isOk(retryResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot schedule retry: ${retryResult.error.message}`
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
