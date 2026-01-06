/**
 * Cancel Transaction Command
 *
 * Cancels a pending transaction.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Command to cancel a transaction
 */
export class CancelTransactionCommand extends BaseCommand<void> {
  readonly commandType = 'transaction.cancel'

  constructor(
    readonly transactionId: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelTransactionCommand
 */
export class CancelTransactionHandler
  implements ICommandHandler<CancelTransactionCommand, void>
{
  readonly handlesCommand = 'transaction.cancel'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: CancelTransactionCommand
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

    // 3. Cancel transaction (domain operation)
    const cancelResult = transaction.cancel(command.reason)
    if (!Result.isOk(cancelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot cancel transaction: ${cancelResult.error.message}`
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
