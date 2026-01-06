/**
 * Start Verification Command
 *
 * Initiates the verification process for a document.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationTier, type VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import { Verification } from '@/domain/verification/aggregates/verification'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to start a verification
 */
export class StartVerificationCommand extends BaseCommand<string> {
  readonly commandType = 'verification.startVerification'

  constructor(
    readonly documentId: string,
    readonly userId: string,
    readonly tier: VerificationTierType,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for StartVerificationCommand
 */
export class StartVerificationHandler
  implements ICommandHandler<StartVerificationCommand, string>
{
  readonly handlesCommand = 'verification.startVerification'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: StartVerificationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(command.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid user ID: ${userIdResult.error.message}`
        )
      )
    }

    // 2. Validate document ID
    if (!command.documentId || command.documentId.trim().length === 0) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Document ID is required'
        )
      )
    }

    // 3. Validate tier
    const tierResult = VerificationTier.create(command.tier)
    if (!Result.isOk(tierResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid verification tier: ${tierResult.error.message}`
        )
      )
    }

    // 4. Create verification aggregate
    const verification = Verification.create({
      documentId: { value: command.documentId },
      userId: userIdResult.value,
      tier: tierResult.value,
    })

    // 5. Start verification
    const startResult = verification.start()
    if (!Result.isOk(startResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot start verification: ${startResult.error.message}`
        )
      )
    }

    // 6. Save verification
    await this.repository.save(verification)

    return Result.ok(verification.id.value)
  }
}
