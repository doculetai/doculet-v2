/**
 * Activate Credits Command
 *
 * Activates purchased credits after successful payment verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditId } from '@/domain/payment/value-objects/credit-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'

/**
 * Command to activate credits
 */
export class ActivateCreditsCommand extends BaseCommand<void> {
  readonly commandType = 'credit.activate'

  constructor(
    readonly creditId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ActivateCreditsCommand
 */
export class ActivateCreditsHandler
  implements ICommandHandler<ActivateCreditsCommand, void>
{
  readonly handlesCommand = 'credit.activate'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    command: ActivateCreditsCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate credit ID
    const creditIdResult = CreditId.create(command.creditId)
    if (!Result.isOk(creditIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid credit ID format'
        )
      )
    }
    const creditId = creditIdResult.value

    // 2. Load credit
    const creditResult = await this.repository.findById(creditId)
    if (!Result.isOk(creditResult) || !creditResult.value) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Credit not found: ${command.creditId}`
        )
      )
    }

    const credit = creditResult.value

    // 3. Activate credits (domain operation)
    const activateResult = credit.activate()
    if (!Result.isOk(activateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot activate credits: ${activateResult.error.message}`
        )
      )
    }

    // 4. Save changes
    const updateResult = await this.repository.update(credit)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update credit: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}

