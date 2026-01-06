/**
 * Create Transaction Command
 *
 * Creates a new payment transaction.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Transaction, type PaymentProvider } from '@/domain/payment/aggregates/transaction'
import type { TransactionTypeValue } from '@/domain/payment/value-objects/transaction-type'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Command to create a transaction
 */
export class CreateTransactionCommand extends BaseCommand<string> {
  readonly commandType = 'transaction.create'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly transactionType: TransactionTypeValue,
    readonly description: string,
    readonly provider?: PaymentProvider,
    readonly metadata?: Record<string, unknown>,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateTransactionCommand
 */
export class CreateTransactionHandler
  implements ICommandHandler<CreateTransactionCommand, string>
{
  readonly handlesCommand = 'transaction.create'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: CreateTransactionCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID
    if (!UserId.isValid(command.userId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    const userId = UserId.fromString(command.userId)

    // 2. Create transaction
    const transactionResult = Transaction.create({
      userId,
      amountKobo: command.amountKobo,
      transactionType: command.transactionType,
      description: command.description,
      provider: command.provider,
      metadata: command.metadata,
    })

    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Cannot create transaction: ${transactionResult.error.message}`
        )
      )
    }

    // 3. Save transaction
    const saveResult = await this.repository.save(transactionResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save transaction: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok(transactionResult.value.id.value)
  }
}
