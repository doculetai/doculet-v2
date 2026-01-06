/**
 * Request Manual Review Command
 *
 * Flags a verification for manual review by an admin.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to request manual review
 */
export class RequestManualReviewCommand extends BaseCommand<void> {
  readonly commandType = 'verification.requestManualReview'

  constructor(
    readonly verificationId: string,
    readonly reason: string,
    readonly requestedBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RequestManualReviewCommand
 */
export class RequestManualReviewHandler
  implements ICommandHandler<RequestManualReviewCommand, void>
{
  readonly handlesCommand = 'verification.requestManualReview'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: RequestManualReviewCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate verification ID
    const verificationIdResult = VerificationId.create(command.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID format'
        )
      )
    }

    // 2. Validate reason
    if (!command.reason || command.reason.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Review reason is required'
        )
      )
    }

    // 3. Load verification
    const verification = await this.repository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${command.verificationId}`
        )
      )
    }

    // 4. Request manual review (domain operation)
    // This would typically be a domain method that sets a flag or status
    // For now, we'll record a fraud signal to flag for review
    const reviewResult = verification.requestManualReview(command.reason)
    if (!Result.isOk(reviewResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot request manual review: ${reviewResult.error.message}`
        )
      )
    }

    // 5. Save changes
    await this.repository.save(verification)

    return Result.ok(undefined)
  }
}
