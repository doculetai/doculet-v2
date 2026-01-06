/**
 * Fail Verification Command
 *
 * Manually marks an identity verification as failed.
 * Note: Completion happens automatically via checkCompletion() in the aggregate.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { IdentityVerificationId } from '@/domain/identity/value-objects'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'

/**
 * Command to fail a verification manually
 */
export class FailVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'identity.failVerification'

  constructor(
    readonly verificationId: string,
    readonly reason: string,
    readonly code?: string,
    readonly canRetry: boolean = true,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FailVerificationCommand
 */
export class FailVerificationHandler
  implements ICommandHandler<FailVerificationCommand, void>
{
  readonly handlesCommand = 'identity.failVerification'

  constructor(private readonly repository: IIdentityVerificationRepository) {}

  async execute(
    command: FailVerificationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Create ID value object
    const idResult = IdentityVerificationId.create(command.verificationId)
    if (!Result.isOk(idResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID'
        )
      )
    }

    // 2. Load verification
    const verification = await this.repository.findById(idResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${command.verificationId}`
        )
      )
    }

    // 3. Check if already complete/failed
    if (verification.isComplete || verification.isFailed) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Cannot fail a verification that is already complete or failed'
        )
      )
    }

    // 4. Fail the verification
    verification.fail({
      reason: command.reason,
      code: command.code,
      failedStep: 'api_error',
      canRetry: command.canRetry,
    })

    // 5. Save updated verification
    await this.repository.update(verification)

    return Result.ok(undefined)
  }
}
