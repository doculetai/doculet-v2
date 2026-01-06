/**
 * Refund Transaction Command
 *
 * Refunds a completed transaction.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Command to refund a transaction
 */
export class RefundTransactionCommand extends BaseCommand<void> {
  readonly commandType = 'transaction.refund'

  constructor(
    readonly transactionId: string,
    readonly reason: string,
    readonly refundedBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RefundTransactionCommand
 */
export class RefundTransactionHandler
  implements ICommandHandler<RefundTransactionCommand, void>
{
  readonly handlesCommand = 'transaction.refund'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: RefundTransactionCommand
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

    // 3. Check if can be refunded
    if (!transaction.canBeRefunded) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Transaction cannot be refunded: status is ${transaction.status.value}`
        )
      )
    }

    // 4. Refund transaction (domain operation)
    const refundResult = transaction.refund(command.reason, command.refundedBy)
    if (!Result.isOk(refundResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot refund transaction: ${refundResult.error.message}`
        )
      )
    }

    // 5. Save changes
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
