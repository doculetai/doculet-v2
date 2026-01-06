/**
 * Get User Notifications Query
 *
 * Retrieves paginated notifications for a specific user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { NotificationChannelType } from '@/domain/notification/value-objects/notification-channel'
import type { NotificationStatusType } from '@/domain/notification/value-objects/notification-status'
import type { NotificationPriorityType } from '@/domain/notification/value-objects/notification-priority'
import type { PaginatedNotificationsDTO } from '../dto/notification-dto'
import { mapNotificationsToSummaries } from './mappers'

export interface GetUserNotificationsOptions {
  channel?: NotificationChannelType | NotificationChannelType[]
  status?: NotificationStatusType | NotificationStatusType[]
  priority?: NotificationPriorityType | NotificationPriorityType[]
  fromDate?: Date
  toDate?: Date
  page?: number
  limit?: number
  sortField?: 'createdAt' | 'priority' | 'status'
  sortDirection?: 'asc' | 'desc'
}

export class GetUserNotificationsQuery extends BaseQuery<PaginatedNotificationsDTO> {
  readonly queryType = 'notification.getUserNotifications'

  constructor(
    readonly userId: string,
    readonly options?: GetUserNotificationsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export class GetUserNotificationsHandler
  implements IQueryHandler<GetUserNotificationsQuery, PaginatedNotificationsDTO>
{
  readonly handlesQuery = 'notification.getUserNotifications'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    query: GetUserNotificationsQuery
  ): Promise<Result<PaginatedNotificationsDTO, ApplicationError>> {
    // Validate user ID
    if (!query.userId || typeof query.userId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    const page = query.options?.page ?? 1
    const limit = Math.min(query.options?.limit ?? 20, 100) // Max 100 per page

    // Fetch paginated notifications
    const result = await this.repository.findByUserId(query.userId, {
      filters: {
        channel: query.options?.channel,
        status: query.options?.status,
        priority: query.options?.priority,
        createdAfter: query.options?.fromDate,
        createdBefore: query.options?.toDate,
      },
      sort: {
        field: query.options?.sortField ?? 'createdAt',
        direction: query.options?.sortDirection ?? 'desc',
      },
      page,
      limit,
    })

    // Map to DTOs
    const dto: PaginatedNotificationsDTO = {
      notifications: mapNotificationsToSummaries(result.notifications),
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    }

    return Result.ok(dto)
  }
}
