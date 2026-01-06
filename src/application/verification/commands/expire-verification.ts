/**
 * Expire Verification Command
 *
 * Expires a verification (typically called by a scheduled job).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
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
    const expireResult = verification.expire('time_expired')
    if (!Result.isOk(expireResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot expire verification: ${expireResult.error.message}`
        )
      )
    }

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
    command: BatchExpireVerificationsCommand
  ): Promise<Result<number, ApplicationError>> {
    // 1. Find expired verifications
    const expiredVerifications = await this.repository.findExpired(command.limit)

    // 2. Expire each one
    let expiredCount = 0
    for (const verification of expiredVerifications) {
      const expireResult = verification.expire('time_expired')
      if (Result.isOk(expireResult)) {
        await this.repository.save(verification)
        expiredCount++
      }
    }

    return Result.ok(expiredCount)
  }
}
