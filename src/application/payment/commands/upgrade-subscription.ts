/**
 * Upgrade Subscription Command
 *
 * Upgrades a subscription to a higher plan.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { SubscriptionPlanType } from '@/domain/payment/value-objects/subscription-plan'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to upgrade a subscription
 */
export class UpgradeSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.upgrade'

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
 * Handler for UpgradeSubscriptionCommand
 */
export class UpgradeSubscriptionHandler
  implements ICommandHandler<UpgradeSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.upgrade'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: UpgradeSubscriptionCommand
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

    // 3. Upgrade subscription (domain operation)
    const upgradeResult = subscription.upgrade(command.newPlan, command.effectiveDate)
    if (!Result.isOk(upgradeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot upgrade subscription: ${upgradeResult.error.message}`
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
