/**
 * Consume Credits Command
 *
 * Consumes credits for a verification or other operation.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { CreditId } from '@/domain/payment/value-objects/credit-id'
import { CreditAmount } from '@/domain/payment/value-objects/credit-amount'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'

/**
 * Command to consume credits
 */
export class ConsumeCreditsCommand extends BaseCommand<void> {
  readonly commandType = 'credit.consume'

  constructor(
    readonly creditId: string,
    readonly amountKobo: number,
    readonly purpose: string,
    readonly verificationId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ConsumeCreditsCommand
 */
export class ConsumeCreditsHandler
  implements ICommandHandler<ConsumeCreditsCommand, void>
{
  readonly handlesCommand = 'credit.consume'

  constructor(private readonly repository: ICreditRepository) {}

  async execute(
    command: ConsumeCreditsCommand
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

    // 3. Validate amount
    const amountResult = CreditAmount.create(command.amountKobo)
    if (!Result.isOk(amountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid credit amount'
        )
      )
    }
    const amount = amountResult.value

    // 4. Consume credits (domain operation)
    const consumeResult = credit.consume(amount, command.purpose)
    if (!Result.isOk(consumeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot consume credits: ${consumeResult.error.message}`
        )
      )
    }

    // 5. Save changes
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

