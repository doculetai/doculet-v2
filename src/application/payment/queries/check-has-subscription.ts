/**
 * Check Has Subscription Query
 *
 * Checks if a user has an active subscription.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'
import type { SubscriptionPlanType } from '@/domain/payment/value-objects/subscription-plan'

/**
 * Subscription status result
 */
export interface HasSubscriptionResult {
  hasActiveSubscription: boolean
  planType: SubscriptionPlanType | null
}

/**
 * Query to check if user has subscription
 */
export class CheckHasSubscriptionQuery extends BaseQuery<HasSubscriptionResult> {
  readonly queryType = 'subscription.checkHas'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CheckHasSubscriptionQuery
 */
export class CheckHasSubscriptionHandler
  implements IQueryHandler<CheckHasSubscriptionQuery, HasSubscriptionResult>
{
  readonly handlesQuery = 'subscription.checkHas'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    query: CheckHasSubscriptionQuery
  ): Promise<Result<HasSubscriptionResult, ApplicationError>> {
    const hasActive = await this.repository.hasActiveSubscription(query.userId)
    const planType = hasActive
      ? await this.repository.getCurrentPlanType(query.userId)
      : null

    return Result.ok({
      hasActiveSubscription: hasActive,
      planType,
    })
  }
}
