/**
 * Downgrade Subscription Command
 *
 * Schedules a subscription downgrade for the next billing period.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { SubscriptionPlanType } from '@/domain/payment/value-objects/subscription-plan'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to downgrade a subscription
 */
export class DowngradeSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.downgrade'

  constructor(
    readonly subscriptionId: string,
    readonly newPlan: SubscriptionPlanType,
    readonly effectiveDate: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DowngradeSubscriptionCommand
 */
export class DowngradeSubscriptionHandler
  implements ICommandHandler<DowngradeSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.downgrade'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: DowngradeSubscriptionCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate subscription ID
    const subscriptionIdResult = SubscriptionId.create(command.subscriptionId)
    if (!Result.isOk(subscriptionIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid subscription ID format'
        )
      )
    }
    const subscriptionId = subscriptionIdResult.value

    // 2. Load subscription
    const subscriptionResult = await this.repository.findById(subscriptionId)
    if (!Result.isOk(subscriptionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Subscription not found: ${command.subscriptionId}`
        )
      )
    }

    const subscription = subscriptionResult.value

    // 3. Downgrade subscription (domain operation)
    const downgradeResult = subscription.downgrade(command.newPlan, command.effectiveDate)
    if (!Result.isOk(downgradeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot downgrade subscription: ${downgradeResult.error.message}`
        )
      )
    }

    // 4. Save changes
    const updateResult = await this.repository.update(subscription)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update subscription: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}

