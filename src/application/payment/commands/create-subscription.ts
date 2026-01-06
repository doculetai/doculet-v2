/**
 * Create Subscription Command
 *
 * Creates a new subscription for a user.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Subscription } from '@/domain/payment/aggregates/subscription'
import type { SubscriptionPlanType, BillingCycleType } from '@/domain/payment/value-objects/subscription-plan'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to create a subscription
 */
export class CreateSubscriptionCommand extends BaseCommand<string> {
  readonly commandType = 'subscription.create'

  constructor(
    readonly userId: string,
    readonly planType: SubscriptionPlanType,
    readonly billingCycle: BillingCycleType,
    readonly autoRenew?: boolean,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateSubscriptionCommand
 */
export class CreateSubscriptionHandler
  implements ICommandHandler<CreateSubscriptionCommand, string>
{
  readonly handlesCommand = 'subscription.create'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: CreateSubscriptionCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Check if user already has active subscription
    const hasActive = await this.repository.hasActiveSubscription(command.userId)
    if (hasActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'User already has an active subscription'
        )
      )
    }

    // 2. Validate user ID
    if (!UserId.isValid(command.userId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    const userId = UserId.fromString(command.userId)

    // 3. Create subscription
    const subscriptionResult = Subscription.create({
      userId,
      planType: command.planType,
      billingCycle: command.billingCycle,
      autoRenew: command.autoRenew,
    })

    if (!Result.isOk(subscriptionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Cannot create subscription: ${subscriptionResult.error.message}`
        )
      )
    }

    // 4. Save subscription
    const saveResult = await this.repository.save(subscriptionResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save subscription: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok(subscriptionResult.value.id.value)
  }
}
