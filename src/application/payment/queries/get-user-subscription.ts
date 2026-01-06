/**
 * Get User Subscription Query
 *
 * Retrieves the active subscription for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { SubscriptionDTO } from '../dto'
import { mapSubscriptionToDTO } from './subscription-mappers'

/**
 * Query to get user's active subscription
 */
export class GetUserSubscriptionQuery extends BaseQuery<SubscriptionDTO | null> {
  readonly queryType = 'subscription.getUserSubscription'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserSubscriptionQuery
 */
export class GetUserSubscriptionHandler
  implements IQueryHandler<GetUserSubscriptionQuery, SubscriptionDTO | null>
{
  readonly handlesQuery = 'subscription.getUserSubscription'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    query: GetUserSubscriptionQuery
  ): Promise<Result<SubscriptionDTO | null, ApplicationError>> {
    const subscriptionResult = await this.repository.findActiveByUserId(
      query.userId
    )

    if (!Result.isOk(subscriptionResult)) {
      // No active subscription is not an error
      return Result.ok(null)
    }

    return Result.ok(mapSubscriptionToDTO(subscriptionResult.value))
  }
}
