/**
 * Expire Verification Command
 *
 * Expires a verification (typically called by a scheduled job).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationResult } from '@/domain/verification/value-objects/verification-result'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to expire a verification
 */
export class ExpireVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'verification.expireVerification'

  constructor(
    readonly verificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ExpireVerificationCommand
 */
export class ExpireVerificationHandler
  implements ICommandHandler<ExpireVerificationCommand, void>
{
  readonly handlesCommand = 'verification.expireVerification'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: ExpireVerificationCommand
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

    // 3. Expire verification (domain operation)
    // Create a failed result to mark as expired
    const verificationResult = VerificationResult.create({
      isSuccess: false,
      message: 'Verification expired',
      verifiedAt: new Date(),
      details: { reason: 'time_expired' },
    })
    verification.fail(verificationResult)

    // 4. Save changes
    await this.repository.save(verification)

    return Result.ok(undefined)
  }
}

/**
 * Batch Expire Verifications Command
 *
 * Expires multiple verifications at once (for scheduled jobs).
 */
export class BatchExpireVerificationsCommand extends BaseCommand<number> {
  readonly commandType = 'verification.batchExpire'

  constructor(
    readonly limit: number = 100,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for BatchExpireVerificationsCommand
 */
export class BatchExpireVerificationsHandler
  implements ICommandHandler<BatchExpireVerificationsCommand, number>
{
  readonly handlesCommand = 'verification.batchExpire'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    _command: BatchExpireVerificationsCommand
  ): Promise<Result<number, ApplicationError>> {
    // TODO: Implement findExpired method in IVerificationRepository
    // For now, return 0 as batch expiration is not yet implemented
    return Result.ok(0)
  }
}
