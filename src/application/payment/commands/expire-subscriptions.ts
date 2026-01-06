/**
 * Expire Subscriptions Command
 *
 * Batch command to expire subscriptions that have ended.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Result of expiration batch
 */
export interface ExpireSubscriptionsResult {
  processedCount: number
  expiredCount: number
  failedCount: number
}

/**
 * Command to expire subscriptions
 */
export class ExpireSubscriptionsCommand extends BaseCommand<ExpireSubscriptionsResult> {
  readonly commandType = 'subscription.expireBatch'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for ExpireSubscriptionsCommand
 */
export class ExpireSubscriptionsHandler
  implements ICommandHandler<ExpireSubscriptionsCommand, ExpireSubscriptionsResult>
{
  readonly handlesCommand = 'subscription.expireBatch'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    _command: ExpireSubscriptionsCommand
  ): Promise<Result<ExpireSubscriptionsResult, ApplicationError>> {
    // 1. Find subscriptions that should expire
    const subscriptions = await this.repository.findShouldExpire()

    let expiredCount = 0
    let failedCount = 0

    // 2. Process each subscription
    for (const subscription of subscriptions) {
      if (!subscription.hasEnded()) continue

      // Expire subscription (domain operation)
      const expireResult = subscription.expire()
      if (!Result.isOk(expireResult)) {
        failedCount++
        continue
      }

      // Save changes
      const updateResult = await this.repository.update(subscription)
      if (!Result.isOk(updateResult)) {
        failedCount++
        continue
      }

      expiredCount++
    }

    return Result.ok({
      processedCount: subscriptions.length,
      expiredCount,
      failedCount,
    })
  }
}
