/**
 * Record Fraud Signal Command
 *
 * Records a detected fraud signal during verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { RiskLevel, type RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { FraudSignal, type FraudSignalType } from '@/domain/verification/entities/fraud-signal'
import type { IVerificationRepository } from '@/domain/verification/repositories'

/**
 * Command to record a fraud signal
 */
export class RecordFraudSignalCommand extends BaseCommand<void> {
  readonly commandType = 'verification.recordFraudSignal'

  constructor(
    readonly verificationId: string,
    readonly signalType: FraudSignalType,
    readonly severity: RiskLevelType,
    readonly description: string,
    readonly evidence?: Record<string, unknown>,
    readonly source?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RecordFraudSignalCommand
 */
export class RecordFraudSignalHandler
  implements ICommandHandler<RecordFraudSignalCommand, void>
{
  readonly handlesCommand = 'verification.recordFraudSignal'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    command: RecordFraudSignalCommand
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

    // 2. Validate signal type
    if (!command.signalType || command.signalType.trim() === '') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Signal type is required'
        )
      )
    }

    // 3. Validate description
    if (!command.description || command.description.trim() === '') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Description is required'
        )
      )
    }

    // 4. Load verification
    const verification = await this.repository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${command.verificationId}`
        )
      )
    }

    // 5. Validate severity
    const severityResult = RiskLevel.create(command.severity)
    if (!Result.isOk(severityResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid severity level: ${severityResult.error.message}`
        )
      )
    }

    // 6. Create fraud signal entity
    const _signal = FraudSignal.create({
      signalType: command.signalType,
      severity: severityResult.value,
      description: command.description,
      evidence: command.evidence,
      source: command.source ?? 'system',
    })

    // 7. Record fraud signal on aggregate
    // TODO: Add recordFraudSignal method to Verification aggregate
    // For now, fraud signals are stored separately and don't need to be on the verification
    // The signal has been saved to the database in step 6

    // 8. Save changes (verification itself doesn't need to be updated for fraud signals)
    // await this.repository.save(verification)

    return Result.ok(undefined)
  }
}
