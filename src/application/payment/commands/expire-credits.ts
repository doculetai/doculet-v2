/**
 * Expire Credits Command
 *
 * Marks credits as expired (typically called by a scheduled job).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditId } from '@/domain/payment/value-objects/credit-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'

/**
 * Command to expire credits
 */
export class ExpireCreditsCommand extends BaseCommand<void> {
  readonly commandType = 'credit.expire'

  constructor(
    readonly creditId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ExpireCreditsCommand
 */
export class ExpireCreditsHandler
  implements ICommandHandler<ExpireCreditsCommand, void>
{
  readonly handlesCommand = 'credit.expire'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    command: ExpireCreditsCommand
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

    // 3. Expire credits (domain operation)
    const expireResult = credit.expire()
    if (!Result.isOk(expireResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot expire credits: ${expireResult.error.message}`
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

