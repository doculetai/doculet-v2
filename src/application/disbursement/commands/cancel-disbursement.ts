/**
 * Cancel Disbursement Command
 *
 * Cancels a disbursement before it is processed.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Command to cancel a disbursement
 */
export class CancelDisbursementCommand extends BaseCommand<void> {
  readonly commandType = 'disbursement.cancel'

  constructor(
    readonly disbursementId: string,
    readonly cancelledBy: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelDisbursementCommand
 */
export class CancelDisbursementHandler
  implements ICommandHandler<CancelDisbursementCommand, void>
{
  readonly handlesCommand = 'disbursement.cancel'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    command: CancelDisbursementCommand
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

    // 3. Cancel disbursement
    const cancelResult = disbursement.cancel(command.cancelledBy, command.reason)
    if (!Result.isOk(cancelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          cancelResult.error.message
        )
      )
    }

    // 4. Save disbursement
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
