/**
 * Complete Disbursement Command
 *
 * Marks a disbursement as completed after successful payment.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Command to complete a disbursement
 */
export class CompleteDisbursementCommand extends BaseCommand<void> {
  readonly commandType = 'disbursement.complete'

  constructor(
    readonly disbursementId: string,
    readonly transactionId?: string,
    readonly paymentReference?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteDisbursementCommand
 */
export class CompleteDisbursementHandler
  implements ICommandHandler<CompleteDisbursementCommand, void>
{
  readonly handlesCommand = 'disbursement.complete'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    command: CompleteDisbursementCommand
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

    // 3. Complete disbursement
    const completeResult = disbursement.complete(new Date(), command.transactionId)
    if (!Result.isOk(completeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          completeResult.error.message
        )
      )
    }

    // 4. Update payment details if provided
    if (command.paymentReference) {
      const updateResult = disbursement.updatePaymentDetails(
        undefined,
        command.paymentReference,
        command.transactionId
      )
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
