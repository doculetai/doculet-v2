/**
 * Complete Verification Command
 *
 * Marks a verification as successfully completed.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationResult } from '@/domain/verification/value-objects/verification-result'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to complete a verification
 */
export class CompleteVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'verification.completeVerification'

  constructor(
    readonly verificationId: string,
    readonly certificateId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteVerificationCommand
 */
export class CompleteVerificationHandler
  implements ICommandHandler<CompleteVerificationCommand, void>
{
  readonly handlesCommand = 'verification.completeVerification'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: CompleteVerificationCommand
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

    // 2. Load verification
    const verification = await this.repository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${command.verificationId}`
        )
      )
    }

    // 3. Complete verification (domain operation)
    const verificationResult = VerificationResult.create({
      isSuccess: true,
      message: 'Verification completed successfully',
      verifiedAt: new Date(),
      details: command.certificateId ? { certificateId: command.certificateId } : undefined,
    })
    verification.complete(verificationResult)

    // 4. Save changes
    await this.repository.save(verification)

    return Result.ok(undefined)
  }
}
