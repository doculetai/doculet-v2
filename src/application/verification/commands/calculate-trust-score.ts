/**
 * Calculate Trust Score Command
 *
 * Calculates and updates the trust score for a verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to calculate trust score
 */
export class CalculateTrustScoreCommand extends BaseCommand<number> {
  readonly commandType = 'verification.calculateTrustScore'

  constructor(
    readonly verificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CalculateTrustScoreCommand
 */
export class CalculateTrustScoreHandler
  implements ICommandHandler<CalculateTrustScoreCommand, number>
{
  readonly handlesCommand = 'verification.calculateTrustScore'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: CalculateTrustScoreCommand
  ): Promise<Result<number, ApplicationError>> {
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

    // 3. Calculate trust score (domain operation)
    const score = verification.calculateTrustScore()

    // 4. Save changes
    await this.repository.save(verification)

    // 5. Return calculated score
    return Result.ok(score.value)
  }
}
