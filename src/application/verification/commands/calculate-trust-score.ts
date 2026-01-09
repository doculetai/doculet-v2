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
import type { ITrustScoreService } from '@/application/student/services/trust-score-service'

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

  constructor(
    private readonly repository: IVerificationRepository,
    private readonly trustScoreService: ITrustScoreService
  ) {}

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

    // 3. Calculate trust score using the service
    const score = await this.trustScoreService.calculateScore(verification.studentId)

    // 4. Note: Trust score is not stored on the verification aggregate
    // It's calculated on-demand or stored separately if needed

    // 5. Return calculated score
    return Result.ok(score)
  }
}
