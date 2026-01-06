/**
 * Set Auto Renew Command
 *
 * Toggles auto-renewal for a subscription.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to set auto-renew
 */
export class SetAutoRenewCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.setAutoRenew'

  constructor(
    readonly subscriptionId: string,
    readonly autoRenew: boolean,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SetAutoRenewCommand
 */
export class SetAutoRenewHandler
  implements ICommandHandler<SetAutoRenewCommand, void>
{
  readonly handlesCommand = 'subscription.setAutoRenew'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: SetAutoRenewCommand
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

    // 3. Set auto-renew (domain operation)
    subscription.setAutoRenew(command.autoRenew)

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
