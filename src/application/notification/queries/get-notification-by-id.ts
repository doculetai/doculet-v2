/**
 * Get Notification By ID Query
 *
 * Retrieves a single notification by its ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { NotificationDTO } from '../dto/notification-dto'
import { mapNotificationToDTO } from './mappers'

export class GetNotificationByIdQuery extends BaseQuery<NotificationDTO> {
  readonly queryType = 'notification.getById'

  constructor(
    readonly notificationId: string,
    readonly requestingUserId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export class GetNotificationByIdHandler
  implements IQueryHandler<GetNotificationByIdQuery, NotificationDTO>
{
  readonly handlesQuery = 'notification.getById'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    query: GetNotificationByIdQuery
  ): Promise<Result<NotificationDTO, ApplicationError>> {
    // Validate notification ID format
    if (!NotificationId.isValid(query.notificationId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid notification ID format'
        )
      )
    }

    const notificationId = NotificationId.fromString(query.notificationId)

    // Fetch notification
    const notification = await this.repository.findById(notificationId)

    if (!notification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Notification not found: ${query.notificationId}`
        )
      )
    }

    // Authorization check - user can only view their own notifications
    if (query.requestingUserId && notification.userId !== query.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to view this notification'
        )
      )
    }

    // Map to DTO
    const dto = mapNotificationToDTO(notification)

    return Result.ok(dto)
  }
}
