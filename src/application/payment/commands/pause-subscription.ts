/**
 * Pause Subscription Command
 *
 * Pauses an active subscription.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to pause a subscription
 */
export class PauseSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.pause'

  constructor(
    readonly subscriptionId: string,
    readonly reason: string,
    readonly resumeDate?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for PauseSubscriptionCommand
 */
export class PauseSubscriptionHandler
  implements ICommandHandler<PauseSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.pause'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: PauseSubscriptionCommand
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

    // 3. Pause subscription (domain operation)
    const pauseResult = subscription.pause(command.reason, command.resumeDate)
    if (!Result.isOk(pauseResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot pause subscription: ${pauseResult.error.message}`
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
