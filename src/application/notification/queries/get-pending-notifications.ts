/**
 * Get Pending Notifications Query
 *
 * Retrieves notifications that are ready to be sent.
 * Used by queue processors to fetch work items.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import type { NotificationSummaryDTO } from '../dto/notification-dto'
import { mapNotificationsToSummaries } from './mappers'

export class GetPendingNotificationsQuery extends BaseQuery<NotificationSummaryDTO[]> {
  readonly queryType = 'notification.getPending'

  constructor(
    readonly limit?: number,
    readonly includeRetries?: boolean,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export class GetPendingNotificationsHandler
  implements IQueryHandler<GetPendingNotificationsQuery, NotificationSummaryDTO[]>
{
  readonly handlesQuery = 'notification.getPending'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    query: GetPendingNotificationsQuery
  ): Promise<Result<NotificationSummaryDTO[], ApplicationError>> {
    const limit = Math.min(query.limit ?? 50, 200) // Max 200 per batch

    // Fetch pending notifications ready to send
    const pending = await this.repository.findPending(limit)

    // Optionally include notifications ready for retry
    let allPending = pending
    if (query.includeRetries) {
      const retries = await this.repository.findReadyForRetry(limit)
      allPending = [...pending, ...retries]
    }

    // Filter to only those that are actually ready (not scheduled for future)
    const readyToSend = allPending.filter((n) => n.isReadyToSend())

    // Map to DTOs
    const dtos = mapNotificationsToSummaries(readyToSend)

    return Result.ok(dtos)
  }
}
