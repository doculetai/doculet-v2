/**
 * Process Disbursement Command
 *
 * Starts processing a disbursement, initiating the payment.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Command to process a disbursement
 */
export class ProcessDisbursementCommand extends BaseCommand<void> {
  readonly commandType = 'disbursement.process'

  constructor(
    readonly disbursementId: string,
    readonly processedBy: string,
    readonly paymentMethod?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ProcessDisbursementCommand
 */
export class ProcessDisbursementHandler
  implements ICommandHandler<ProcessDisbursementCommand, void>
{
  readonly handlesCommand = 'disbursement.process'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    command: ProcessDisbursementCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate disbursement ID
    if (!DisbursementId.isValid(command.disbursementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid disbursement ID format'
        )
      )
    }

    const disbursementId = DisbursementId.fromString(command.disbursementId)

    // 2. Load disbursement
    const disbursementResult = await this.disbursementRepository.findById(disbursementId)
    if (!Result.isOk(disbursementResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          'Disbursement not found'
        )
      )
    }

    const disbursement = disbursementResult.value

    // 3. Start processing
    const processResult = disbursement.startProcessing(command.processedBy)
    if (!Result.isOk(processResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          processResult.error.message
        )
      )
    }

    // 4. Update payment details if provided
    if (command.paymentMethod) {
      const updateResult = disbursement.updatePaymentDetails(command.paymentMethod)
      if (!Result.isOk(updateResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            updateResult.error.message
          )
        )
      }
    }

    // 5. Save disbursement
    const saveResult = await this.disbursementRepository.update(disbursement)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
