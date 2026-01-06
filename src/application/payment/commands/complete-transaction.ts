/**
 * Complete Transaction Command
 *
 * Completes a pending transaction.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Command to complete a transaction
 */
export class CompleteTransactionCommand extends BaseCommand<void> {
  readonly commandType = 'transaction.complete'

  constructor(
    readonly transactionId: string,
    readonly providerReference?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteTransactionCommand
 */
export class CompleteTransactionHandler
  implements ICommandHandler<CompleteTransactionCommand, void>
{
  readonly handlesCommand = 'transaction.complete'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: CompleteTransactionCommand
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

    // 3. Complete transaction (domain operation)
    const completeResult = transaction.complete(command.providerReference)
    if (!Result.isOk(completeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot complete transaction: ${completeResult.error.message}`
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
