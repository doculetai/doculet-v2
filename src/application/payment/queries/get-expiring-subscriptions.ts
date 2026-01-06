/**
 * Get Expiring Subscriptions Query
 *
 * Retrieves subscriptions expiring within a given number of days.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { SubscriptionSummaryDTO } from '../dto'
import { mapSubscriptionToSummary } from './subscription-mappers'

/**
 * Query to get expiring subscriptions
 */
export class GetExpiringSubscriptionsQuery extends BaseQuery<SubscriptionSummaryDTO[]> {
  readonly queryType = 'subscription.getExpiring'

  constructor(
    readonly days: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetExpiringSubscriptionsQuery
 */
export class GetExpiringSubscriptionsHandler
  implements IQueryHandler<GetExpiringSubscriptionsQuery, SubscriptionSummaryDTO[]>
{
  readonly handlesQuery = 'subscription.getExpiring'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    query: GetExpiringSubscriptionsQuery
  ): Promise<Result<SubscriptionSummaryDTO[], ApplicationError>> {
    const subscriptions = await this.repository.findExpiringWithinDays(
      query.days,
      query.limit ?? 100
    )

    return Result.ok(subscriptions.map(mapSubscriptionToSummary))
  }
}
