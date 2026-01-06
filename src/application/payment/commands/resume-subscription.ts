/**
 * Resume Subscription Command
 *
 * Resumes a paused subscription.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SubscriptionId } from '@/domain/payment/value-objects/subscription-id'
import type { ISubscriptionRepository } from '@/domain/payment/repositories/subscription-repository'

/**
 * Command to resume a subscription
 */
export class ResumeSubscriptionCommand extends BaseCommand<void> {
  readonly commandType = 'subscription.resume'

  constructor(
    readonly subscriptionId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ResumeSubscriptionCommand
 */
export class ResumeSubscriptionHandler
  implements ICommandHandler<ResumeSubscriptionCommand, void>
{
  readonly handlesCommand = 'subscription.resume'

  constructor(private readonly repository: ISubscriptionRepository) {}

  async execute(
    command: ResumeSubscriptionCommand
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

    // 3. Resume subscription (domain operation)
    const resumeResult = subscription.resume()
    if (!Result.isOk(resumeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot resume subscription: ${resumeResult.error.message}`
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
