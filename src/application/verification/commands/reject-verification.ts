/**
 * Reject Verification Command
 *
 * Marks a verification as rejected with a reason.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to reject a verification
 */
export class RejectVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'verification.rejectVerification'

  constructor(
    readonly verificationId: string,
    readonly reason: string,
    readonly rejectedBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectVerificationCommand
 */
export class RejectVerificationHandler
  implements ICommandHandler<RejectVerificationCommand, void>
{
  readonly handlesCommand = 'verification.rejectVerification'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: RejectVerificationCommand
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
          'Rejection reason is required'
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

    // 4. Reject verification (domain operation)
    const rejectResult = verification.reject(command.reason)
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot reject verification: ${rejectResult.error.message}`
        )
      )
    }

    // 5. Save changes
    await this.repository.save(verification)

    return Result.ok(undefined)
  }
}
