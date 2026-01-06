/**
 * Get Notification Stats Query
 *
 * Retrieves notification statistics for a user or system-wide.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { INotificationRepository } from '@/domain/notification/repositories/notification-repository'
import { NOTIFICATION_CHANNELS, type NotificationChannelType } from '@/domain/notification/value-objects/notification-channel'
import { PRIORITY_LEVELS, type NotificationPriorityType } from '@/domain/notification/value-objects/notification-priority'
import type { NotificationStatsDTO } from '../dto/notification-dto'

export class GetNotificationStatsQuery extends BaseQuery<NotificationStatsDTO> {
  readonly queryType = 'notification.getStats'

  constructor(
    readonly userId?: string, // Optional - if not provided, returns system-wide stats
    correlationId?: string
  ) {
    super(correlationId)
  }
}

export class GetNotificationStatsHandler
  implements IQueryHandler<GetNotificationStatsQuery, NotificationStatsDTO>
{
  readonly handlesQuery = 'notification.getStats'

  constructor(private readonly repository: INotificationRepository) {}

  async execute(
    query: GetNotificationStatsQuery
  ): Promise<Result<NotificationStatsDTO, ApplicationError>> {
    try {
      // Get basic stats from repository
      const baseStats = query.userId
        ? await this.repository.getStats(query.userId)
        : await this.getSystemStats()

      // Get counts by channel
      const byChannel = await this.getCountsByChannel(query.userId)

      // Get counts by priority
      const byPriority = await this.getCountsByPriority(query.userId)

      // Calculate delivery rate
      const totalAttempted = baseStats.sent + baseStats.delivered + baseStats.failed
      const deliveryRate = totalAttempted > 0
        ? (baseStats.delivered / totalAttempted) * 100
        : 0

      // Calculate average attempts (approximate from delivered notifications)
      const averageAttempts = baseStats.delivered > 0
        ? 1.5 // Default estimate, would need more data for accuracy
        : 0

      const stats: NotificationStatsDTO = {
        total: baseStats.total,
        pending: baseStats.pending,
        queued: 0, // Would need separate count
        sent: baseStats.sent,
        delivered: baseStats.delivered,
        failed: baseStats.failed,
        cancelled: 0, // Would need separate count
        byChannel,
        byPriority,
        deliveryRate: Math.round(deliveryRate * 100) / 100,
        averageAttempts,
      }

      return Result.ok(stats)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          `Failed to get notification stats: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  private async getSystemStats(): Promise<{
    total: number
    pending: number
    sent: number
    delivered: number
    failed: number
  }> {
    // System-wide stats would aggregate across all users
    // This is a simplified implementation
    const pending = await this.repository.countByStatus('pending')
    const sent = await this.repository.countByStatus('sent')
    const delivered = await this.repository.countByStatus('delivered')
    const failed = await this.repository.countByStatus('failed')

    return {
      total: pending + sent + delivered + failed,
      pending,
      sent,
      delivered,
      failed,
    }
  }

  private async getCountsByChannel(
    userId?: string
  ): Promise<Record<NotificationChannelType, number>> {
    const result: Record<NotificationChannelType, number> = {
      email: 0,
      sms: 0,
      in_app: 0,
      push: 0,
    }

    // Count by each channel
    for (const channel of NOTIFICATION_CHANNELS) {
      const count = userId
        ? await this.repository.countByUser(userId, { channel })
        : 0 // Would need system-wide count method
      result[channel] = count
    }

    return result
  }

  private async getCountsByPriority(
    userId?: string
  ): Promise<Record<NotificationPriorityType, number>> {
    const result: Record<NotificationPriorityType, number> = {
      low: 0,
      normal: 0,
      high: 0,
      critical: 0,
    }

    // Count by each priority
    for (const priority of PRIORITY_LEVELS) {
      const count = userId
        ? await this.repository.countByUser(userId, { priority })
        : 0 // Would need system-wide count method
      result[priority] = count
    }

    return result
  }
}
