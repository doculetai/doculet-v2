/**
 * Approve Disbursement Command
 *
 * Approves a pending disbursement, allowing it to proceed to processing.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import type { IDisbursementRepository } from '@/domain/sponsorship/repositories/disbursement-repository'

/**
 * Command to approve a disbursement
 */
export class ApproveDisbursementCommand extends BaseCommand<void> {
  readonly commandType = 'disbursement.approve'

  constructor(
    readonly disbursementId: string,
    readonly approvedBy: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ApproveDisbursementCommand
 */
export class ApproveDisbursementHandler
  implements ICommandHandler<ApproveDisbursementCommand, void>
{
  readonly handlesCommand = 'disbursement.approve'

  constructor(
    private readonly disbursementRepository: IDisbursementRepository
  ) {}

  async execute(
    command: ApproveDisbursementCommand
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

    // 3. Approve disbursement
    const approveResult = disbursement.approve(command.approvedBy)
    if (!Result.isOk(approveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          approveResult.error.message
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
