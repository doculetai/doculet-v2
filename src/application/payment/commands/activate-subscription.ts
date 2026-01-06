/**
 * Activate Subscription Command
 *
 * Activates a pending subscription after successful payment.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import { PaymentReference } from '@/domain/payment/value-objects/payment-reference'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to activate a subscription
 */
export class ActivateSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.activate'

  constructor(
    readonly subscriptionId: string,
    readonly paymentReference: string,
    readonly transactionId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ActivateSubscriptionCommand
 */
export class ActivateSubscriptionHandler
  implements ICommandHandler<ActivateSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.activate'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: ActivateSubscriptionCommand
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

    // 3. Validate payment reference
    const paymentRefResult = PaymentReference.create(command.paymentReference)
    if (!Result.isOk(paymentRefResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid payment reference format'
        )
      )
    }
    const paymentReference = paymentRefResult.value

    // 4. Activate subscription (domain operation)
    const activateResult = subscription.activate(paymentReference, command.transactionId)
    if (!Result.isOk(activateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot activate subscription: ${activateResult.error.message}`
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
