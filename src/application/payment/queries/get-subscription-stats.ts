/**
 * Get Subscription Stats Query
 *
 * Retrieves subscription statistics (admin).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { SubscriptionPlanType } from '@/domain/payment/value-objects/subscription-plan'

/**
 * Subscription statistics DTO
 */
export interface SubscriptionStatsDTO {
  totalSubscriptions: number
  activeSubscriptions: number
  pausedSubscriptions: number
  cancelledSubscriptions: number
  expiredSubscriptions: number
  byPlan: Record<SubscriptionPlanType, number>
  monthlyRecurringRevenue: {
    kobo: number
    naira: number
    formatted: string
  }
  churnRate: number
}

/**
 * Query to get subscription statistics
 */
export class GetSubscriptionStatsQuery extends BaseQuery<SubscriptionStatsDTO> {
  readonly queryType = 'subscription.getStats'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetSubscriptionStatsQuery
 */
export class GetSubscriptionStatsHandler
  implements IQueryHandler<GetSubscriptionStatsQuery, SubscriptionStatsDTO>
{
  readonly handlesQuery = 'subscription.getStats'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    _query: GetSubscriptionStatsQuery
  ): Promise<Result<SubscriptionStatsDTO, ApplicationError>> {
    const stats = await this.repository.getStats()

    return Result.ok({
      totalSubscriptions: stats.totalSubscriptions,
      activeSubscriptions: stats.activeSubscriptions,
      pausedSubscriptions: stats.pausedSubscriptions,
      cancelledSubscriptions: stats.cancelledSubscriptions,
      expiredSubscriptions: stats.expiredSubscriptions,
      byPlan: stats.byPlan,
      monthlyRecurringRevenue: {
        kobo: stats.totalMRR,
        naira: stats.totalMRR / 100,
        formatted: `₦${(stats.totalMRR / 100).toLocaleString()}`,
      },
      churnRate: stats.churnRate,
    })
  }
}
