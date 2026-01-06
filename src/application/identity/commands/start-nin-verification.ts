/**
 * Start NIN Verification Command
 *
 * Initiates a NIN verification workflow for a user.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes, ExternalServiceError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { NIN } from '@/domain/shared/value-objects'
import { IdentityVerification, IdentityVerificationType } from '@/domain/identity'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IIdentityVerificationService } from '@/domain/identity/services'

/**
 * Command to start NIN verification
 */
export class StartNINVerificationCommand extends BaseCommand<string> {
  readonly commandType = 'identity.startNINVerification'

  constructor(
    readonly userId: string,
    readonly nin: string,
    readonly providedName: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for StartNINVerificationCommand
 */
export class StartNINVerificationHandler
  implements ICommandHandler<StartNINVerificationCommand, string>
{
  readonly handlesCommand = 'identity.startNINVerification'

  constructor(
    private readonly repository: IIdentityVerificationRepository,
    private readonly identityService: IIdentityVerificationService
  ) {}

  async execute(
    command: StartNINVerificationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate NIN format
    const ninResult = NIN.create(command.nin)
    if (!Result.isOk(ninResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid NIN format: ${ninResult.error.message}`
        )
      )
    }
    const nin = ninResult.value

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
    const verificationTypeResult = IdentityVerificationType.create('nin')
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
      nin: nin,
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

    // 6. Call Dojah API for NIN verification
    const apiResult = await this.identityService.verifyNIN(nin, command.providedName)

    if (!Result.isOk(apiResult)) {
      // Mark verification as failed
      verification.fail({
        reason: apiResult.error.message,
        code: 'NIN_API_ERROR',
        failedStep: 'nin',
        canRetry: true,
      })

      // Save failed verification
      await this.repository.save(verification)

      return Result.fail(
        new ExternalServiceError('Dojah', apiResult.error.message)
      )
    }

    // 7. Process NIN verification result (this may auto-complete if only NIN required)
    const ninData = apiResult.value
    const recordResult = verification.recordNINResult(ninData)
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
