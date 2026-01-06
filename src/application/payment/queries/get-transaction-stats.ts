/**
 * Get Transaction Stats Query
 *
 * Retrieves transaction statistics for a user or system.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ITransactionRepository } from '@/domain/payment/repositories/transaction-repository'

/**
 * Transaction statistics DTO
 */
export interface TransactionStatsDTO {
  totalTransactions: number
  totalAmount: {
    kobo: number
    naira: number
    formatted: string
  }
  completedCount: number
  completedAmount: {
    kobo: number
    naira: number
    formatted: string
  }
  failedCount: number
  refundedCount: number
  refundedAmount: {
    kobo: number
    naira: number
    formatted: string
  }
  pendingCount: number
  pendingAmount: {
    kobo: number
    naira: number
    formatted: string
  }
}

/**
 * Query to get transaction statistics
 */
export class GetTransactionStatsQuery extends BaseQuery<TransactionStatsDTO> {
  readonly queryType = 'transaction.getStats'

  constructor(
    readonly userId?: string, // Optional - if not provided, returns system stats
    readonly startDate?: Date,
    readonly endDate?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetTransactionStatsQuery
 */
export class GetTransactionStatsHandler
  implements IQueryHandler<GetTransactionStatsQuery, TransactionStatsDTO>
{
  readonly handlesQuery = 'transaction.getStats'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetTransactionStatsQuery
  ): Promise<Result<TransactionStatsDTO, ApplicationError>> {
    const dateRange =
      query.startDate && query.endDate
        ? { start: query.startDate, end: query.endDate }
        : undefined

    const stats = query.userId
      ? await this.repository.getStatsByUserId(query.userId, dateRange)
      : await this.repository.getStats(dateRange)

    return Result.ok({
      totalTransactions: stats.totalTransactions,
      totalAmount: this.formatAmount(stats.totalAmountKobo),
      completedCount: stats.completedCount,
      completedAmount: this.formatAmount(stats.completedAmountKobo),
      failedCount: stats.failedCount,
      refundedCount: stats.refundedCount,
      refundedAmount: this.formatAmount(stats.refundedAmountKobo),
      pendingCount: stats.pendingCount,
      pendingAmount: this.formatAmount(stats.pendingAmountKobo),
    })
  }

  private formatAmount(kobo: number): {
    kobo: number
    naira: number
    formatted: string
  } {
    return {
      kobo,
      naira: kobo / 100,
      formatted: `₦${(kobo / 100).toLocaleString()}`,
    }
  }
}
