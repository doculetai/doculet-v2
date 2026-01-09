/**
 * Reject Disbursement Command
 *
 * Rejects a pending disbursement, cancelling it with a reason.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Command to reject a disbursement
 */
export class RejectDisbursementCommand extends BaseCommand<void> {
  readonly commandType = 'disbursement.reject'

  constructor(
    readonly disbursementId: string,
    readonly rejectedBy: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectDisbursementCommand
 */
export class RejectDisbursementHandler
  implements ICommandHandler<RejectDisbursementCommand, void>
{
  readonly handlesCommand = 'disbursement.reject'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    command: RejectDisbursementCommand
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

    // 3. Reject disbursement
    const rejectResult = disbursement.reject(command.rejectedBy, command.reason)
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          rejectResult.error.message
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
