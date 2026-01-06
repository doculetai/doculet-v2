/**
 * Get Unread Count Query
 *
 * Returns the count of unread in-app notifications for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'

/**
 * Result of unread count query
 */
export interface UnreadCountResult {
  count: number
  hasUnread: boolean
}

/**
 * Query to get unread notification count
 */
export class GetUnreadCountQuery extends BaseQuery<UnreadCountResult> {
  readonly queryType = 'notification.getUnreadCount'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUnreadCountQuery
 */
export class GetUnreadCountHandler
  implements IQueryHandler<GetUnreadCountQuery, UnreadCountResult>
{
  readonly handlesQuery = 'notification.getUnreadCount'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    query: GetUnreadCountQuery
  ): Promise<Result<UnreadCountResult, ApplicationError>> {
    try {
      // Get all in-app notifications for user that are not read
      // We need to count delivered/sent notifications that are unread
      const paginatedResult = await this.repository.findByUserId(query.userId, {
        filters: {
          channel: 'in_app',
          status: ['delivered', 'sent'],
        },
        limit: 100,
      })

      // Count unread notifications
      const unreadCount = paginatedResult.notifications.filter(
        (n) => !n.isRead
      ).length

      return Result.ok({
        count: unreadCount,
        hasUnread: unreadCount > 0,
      })
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to get unread count: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }
}
