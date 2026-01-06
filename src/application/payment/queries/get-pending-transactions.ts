/**
 * Get Pending Transactions Query
 *
 * Retrieves pending transactions for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'
import type { TransactionSummaryDTO } from '../dto'
import { mapTransactionToSummary } from './transaction-mappers'

/**
 * Query to get pending transactions
 */
export class GetPendingTransactionsQuery extends BaseQuery<TransactionSummaryDTO[]> {
  readonly queryType = 'transaction.getPending'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPendingTransactionsQuery
 */
export class GetPendingTransactionsHandler
  implements IQueryHandler<GetPendingTransactionsQuery, TransactionSummaryDTO[]>
{
  readonly handlesQuery = 'transaction.getPending'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetPendingTransactionsQuery
  ): Promise<Result<TransactionSummaryDTO[], ApplicationError>> {
    const result = await this.repository.findByUserId(query.userId, {
      filters: { status: 'pending' },
      sort: { field: 'createdAt', direction: 'desc' },
    })

    return Result.ok(result.transactions.map(mapTransactionToSummary))
  }
}
