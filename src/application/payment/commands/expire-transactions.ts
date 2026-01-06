/**
 * Expire Transactions Command
 *
 * Batch command to expire all pending transactions that have passed their expiry.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Result of expiration batch
 */
export interface ExpireTransactionsResult {
  processedCount: number
  expiredCount: number
  failedCount: number
}

/**
 * Command to expire transactions
 */
export class ExpireTransactionsCommand extends BaseCommand<ExpireTransactionsResult> {
  readonly commandType = 'transaction.expireBatch'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for ExpireTransactionsCommand
 */
export class ExpireTransactionsHandler
  implements ICommandHandler<ExpireTransactionsCommand, ExpireTransactionsResult>
{
  readonly handlesCommand = 'transaction.expireBatch'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    _command: ExpireTransactionsCommand
  ): Promise<Result<ExpireTransactionsResult, ApplicationError>> {
    // 1. Find expired transactions
    const expiredTransactions = await this.repository.findExpired()

    let expiredCount = 0
    let failedCount = 0

    // 2. Process each transaction
    for (const transaction of expiredTransactions) {
      if (!transaction.shouldExpire()) continue

      // Expire transaction (domain operation)
      const expireResult = transaction.expire()
      if (!Result.isOk(expireResult)) {
        failedCount++
        continue
      }

      // Save changes
      const updateResult = await this.repository.update(transaction)
      if (!Result.isOk(updateResult)) {
        failedCount++
        continue
      }

      expiredCount++
    }

    return Result.ok({
      processedCount: expiredTransactions.length,
      expiredCount,
      failedCount,
    })
  }
}
