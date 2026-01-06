/**
 * Start BVN Verification Command
 *
 * Initiates a BVN verification workflow for a user.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, ExternalServiceError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BVN } from '@/domain/shared/value-objects'
import { IdentityVerification, IdentityVerificationType } from '@/domain/identity'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IIdentityVerificationService } from '@/domain/identity/services'

/**
 * Command to start BVN verification
 */
export class StartBVNVerificationCommand extends BaseCommand<string> {
  readonly commandType = 'identity.startBVNVerification'

  constructor(
    readonly userId: string,
    readonly bvn: string,
    readonly providedName: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Result returned on successful BVN verification start
 */
export interface StartBVNVerificationResult {
  verificationId: string
  status: string
}

/**
 * Handler for StartBVNVerificationCommand
 */
export class StartBVNVerificationHandler
  implements ICommandHandler<StartBVNVerificationCommand, string>
{
  readonly handlesCommand = 'identity.startBVNVerification'

  constructor(
    private readonly repository: IIdentityVerificationRepository,
    private readonly identityService: IIdentityVerificationService
  ) {}

  async execute(
    command: StartBVNVerificationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate BVN format
    const bvnResult = BVN.create(command.bvn)
    if (!Result.isOk(bvnResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid BVN format: ${bvnResult.error.message}`
        )
      )
    }
    const bvn = bvnResult.value

    // 2. Check for existing pending verification
    const hasPending = await this.repository.hasPendingVerification(command.userId)
    if (hasPending) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'User already has a pending identity verification'
        )
      )
    }

    // 3. Create verification type
    const verificationTypeResult = IdentityVerificationType.create('bvn')
    if (!Result.isOk(verificationTypeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification type'
        )
      )
    }

    // 4. Create new verification aggregate
    const verificationResult = IdentityVerification.create({
      userId: command.userId,
      verificationType: verificationTypeResult.value,
      providedName: command.providedName,
      bvn: bvn,
    })

    if (!Result.isOk(verificationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          verificationResult.error.message
        )
      )
    }

    const verification = verificationResult.value

    // 5. Start verification process
    const startResult = verification.startVerification('dojah')
    if (!Result.isOk(startResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          startResult.error.message
        )
      )
    }

    // 6. Call Dojah API for BVN verification
    const apiResult = await this.identityService.verifyBVN(bvn, command.providedName)

    if (!Result.isOk(apiResult)) {
      // Mark verification as failed
      verification.fail({
        reason: apiResult.error.message,
        code: 'BVN_API_ERROR',
        failedStep: 'bvn',
        canRetry: true,
      })

      // Save failed verification
      await this.repository.save(verification)

      return Result.fail(
        new ExternalServiceError('Dojah', apiResult.error.message)
      )
    }

    // 7. Process BVN verification result (this may auto-complete if only BVN required)
    const bvnData = apiResult.value
    const recordResult = verification.recordBVNResult(bvnData)
    if (!Result.isOk(recordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          recordResult.error.message
        )
      )
    }

    // 8. Save verification
    await this.repository.save(verification)

    return Result.ok(verification.id.value)
  }
}
