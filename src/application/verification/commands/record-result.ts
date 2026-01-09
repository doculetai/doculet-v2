/**
 * Record Verification Result Command
 *
 * Records the result of a verification step (AI, bank, identity).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationResult, type VerificationStepType } from '@/domain/verification/entities/verification-result'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to record a verification step result
 */
export class RecordVerificationResultCommand extends BaseCommand<void> {
  readonly commandType = 'verification.recordResult'

  constructor(
    readonly verificationId: string,
    readonly stepType: VerificationStepType,
    readonly success: boolean,
    readonly confidence: number,
    readonly rawData?: Record<string, unknown>,
    readonly errorMessage?: string,
    readonly durationMs?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RecordVerificationResultCommand
 */
export class RecordVerificationResultHandler
  implements ICommandHandler<RecordVerificationResultCommand, void>
{
  readonly handlesCommand = 'verification.recordResult'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: RecordVerificationResultCommand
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

    // 3. Validate confidence score
    const confidenceResult = TrustScore.create(command.confidence)
    if (!Result.isOk(confidenceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid confidence score: ${confidenceResult.error.message}`
        )
      )
    }

    // 4. Create verification result entity
    const resultEntity = VerificationResult.create({
      stepType: command.stepType,
      success: command.success,
      confidence: confidenceResult.value,
      rawData: command.rawData,
      errorMessage: command.errorMessage,
      durationMs: command.durationMs ?? 0,
    })

    if (!Result.isOk(resultEntity)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid verification result: ${resultEntity.error.message}`
        )
      )
    }

    // 5. Save the verification result to the verification_results table
    try {
      await this.repository.saveResult(verificationIdResult.value, resultEntity.value)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.COMMAND_EXECUTION_FAILED,
          `Failed to save verification result: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
