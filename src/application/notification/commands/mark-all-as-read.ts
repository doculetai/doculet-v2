/**
 * Mark All As Read Command
 *
 * Marks all unread in-app notifications for a user as read.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Command to mark all notifications as read
 */
export class MarkAllAsReadCommand extends BaseCommand<number> {
  readonly commandType = 'notification.markAllAsRead'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkAllAsReadCommand
 */
export class MarkAllAsReadHandler
  implements ICommandHandler<MarkAllAsReadCommand, number>
{
  readonly handlesCommand = 'notification.markAllAsRead'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    command: MarkAllAsReadCommand
  ): Promise<Result<number, ApplicationError>> {
    // 1. Get all unread in-app notifications for the user
    const paginatedResult = await this.repository.findByUserId(command.userId, {
      filters: {
        channel: 'in_app',
        status: ['delivered', 'sent'],
      },
      limit: 100, // Process in batches
    })

    // Filter to only unread notifications
    const unreadNotifications = paginatedResult.notifications.filter(
      (n) => !n.isRead
    )

    if (unreadNotifications.length === 0) {
      return Result.ok(0)
    }

    // 2. Mark each as read
    let markedCount = 0
    const errors: string[] = []

    for (const notification of unreadNotifications) {
      const markResult = notification.markAsRead()
      if (Result.isOk(markResult)) {
        const saveResult = await this.repository.update(notification)
        if (Result.isOk(saveResult)) {
          markedCount++
        } else {
          errors.push(`Failed to save notification ${notification.id.value}`)
        }
      }
    }

    // If all failed, return error
    if (markedCount === 0 && errors.length > 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to mark notifications as read: ${errors.join(', ')}`
        )
      )
    }

    return Result.ok(markedCount)
  }
}
