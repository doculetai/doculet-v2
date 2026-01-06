/**
 * Cancel Subscription Command
 *
 * Cancels a subscription.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to cancel a subscription
 */
export class CancelSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.cancel'

  constructor(
    readonly subscriptionId: string,
    readonly reason: string,
    readonly cancelledBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelSubscriptionCommand
 */
export class CancelSubscriptionHandler
  implements ICommandHandler<CancelSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.cancel'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: CancelSubscriptionCommand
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

    // 3. Validate user ID
    const userIdResult = UserId.create(command.cancelledBy)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }
    const userId = userIdResult.value

    // 4. Cancel subscription (domain operation)
    const cancelResult = subscription.cancel(command.reason, userId)
    if (!Result.isOk(cancelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot cancel subscription: ${cancelResult.error.message}`
        )
      )
    }

    // 5. Save changes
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
