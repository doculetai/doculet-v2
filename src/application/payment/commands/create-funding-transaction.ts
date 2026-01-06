/**
 * Create Funding Transaction Command
 *
 * Creates a transaction for wallet funding.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Transaction, type PaymentProvider } from '@/domain/payment/aggregates/transaction'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Funding transaction result
 */
export interface FundingTransactionResult {
  transactionId: string
  reference: string
}

/**
 * Command to create a funding transaction
 */
export class CreateFundingTransactionCommand extends BaseCommand<FundingTransactionResult> {
  readonly commandType = 'transaction.createFunding'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly provider?: PaymentProvider,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateFundingTransactionCommand
 */
export class CreateFundingTransactionHandler
  implements ICommandHandler<CreateFundingTransactionCommand, FundingTransactionResult>
{
  readonly handlesCommand = 'transaction.createFunding'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    command: CreateFundingTransactionCommand
  ): Promise<Result<FundingTransactionResult, ApplicationError>> {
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

    // 2. Create funding transaction
    const transactionResult = Transaction.createFunding(
      userId,
      command.amountKobo,
      command.provider
    )

    if (!Result.isOk(transactionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Cannot create funding transaction: ${transactionResult.error.message}`
        )
      )
    }

    const transaction = transactionResult.value

    // 3. Save transaction
    const saveResult = await this.repository.save(transaction)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save transaction: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok({
      transactionId: transaction.id.value,
      reference: transaction.reference.value,
    })
  }
}
