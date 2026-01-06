/**
 * Get Recent Transactions Query
 *
 * Retrieves recent transactions for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { TransactionSummaryDTO } from '../dto'
import { mapTransactionToSummary } from './transaction-mappers'

/**
 * Query to get recent transactions
 */
export class GetRecentTransactionsQuery extends BaseQuery<TransactionSummaryDTO[]> {
  readonly queryType = 'transaction.getRecent'

  constructor(
    readonly userId: string,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetRecentTransactionsQuery
 */
export class GetRecentTransactionsHandler
  implements IQueryHandler<GetRecentTransactionsQuery, TransactionSummaryDTO[]>
{
  readonly handlesQuery = 'transaction.getRecent'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetRecentTransactionsQuery
  ): Promise<Result<TransactionSummaryDTO[], ApplicationError>> {
    const transactions = await this.repository.findRecentByUserId(
      query.userId,
      query.limit ?? 10
    )

    return Result.ok(transactions.map(mapTransactionToSummary))
  }
}
