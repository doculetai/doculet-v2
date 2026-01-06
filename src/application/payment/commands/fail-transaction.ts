/**
 * Fail Transaction Command
 *
 * Marks a transaction as failed.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Command to fail a transaction
 */
export class FailTransactionCommand extends BaseCommand<void> {
  readonly commandType = 'transaction.fail'

  constructor(
    readonly transactionId: string,
    readonly reason: string,
    readonly errorCode?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FailTransactionCommand
 */
export class FailTransactionHandler
  implements ICommandHandler<FailTransactionCommand, void>
{
  readonly handlesCommand = 'transaction.fail'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: FailTransactionCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate transaction ID
    const transactionIdResult = TransactionId.create(command.transactionId)
    if (!Result.isOk(transactionIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid transaction ID format'
        )
      )
    }

    const transactionId = transactionIdResult.value

    // 2. Load transaction
    const transactionResult = await this.repository.findById(transactionId)
    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Transaction not found: ${command.transactionId}`
        )
      )
    }

    const transaction = transactionResult.value

    // 3. Fail transaction (domain operation)
    const failResult = transaction.fail(command.reason, command.errorCode)
    if (!Result.isOk(failResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot fail transaction: ${failResult.error.message}`
        )
      )
    }

    // 4. Save changes
    const updateResult = await this.repository.update(transaction)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update transaction: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
