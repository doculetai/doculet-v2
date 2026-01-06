/**
 * Get User Transactions Query
 *
 * Retrieves transactions for a user with pagination and filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { TransactionStatusType } from '@/domain/payment/value-objects/transaction-status'
import type { TransactionTypeValue } from '@/domain/payment/value-objects/transaction-type'
import type { PaymentProvider } from '@/domain/payment/aggregates/transaction'
import type {
  ITransactionRepository,
  TransactionFilterOptions,
  TransactionSortOptions,
} from '@/domain/payment/repositories/transaction-repository'
import type { TransactionSummaryDTO, PaginatedTransactionsDTO } from '../dto'
import { mapTransactionToSummary } from './transaction-mappers'

/**
 * Query options
 */
export interface GetUserTransactionsOptions {
  status?: TransactionStatusType | TransactionStatusType[]
  transactionType?: TransactionTypeValue | TransactionTypeValue[]
  provider?: PaymentProvider | PaymentProvider[]
  minAmountKobo?: number
  maxAmountKobo?: number
  startDate?: Date
  endDate?: Date
  sortField?: 'createdAt' | 'completedAt' | 'amount' | 'status'
  sortDirection?: 'asc' | 'desc'
  page?: number
  limit?: number
}

/**
 * Query to get user transactions
 */
export class GetUserTransactionsQuery extends BaseQuery<PaginatedTransactionsDTO> {
  readonly queryType = 'transaction.getUserTransactions'

  constructor(
    readonly userId: string,
    readonly options?: GetUserTransactionsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserTransactionsQuery
 */
export class GetUserTransactionsHandler
  implements IQueryHandler<GetUserTransactionsQuery, PaginatedTransactionsDTO>
{
  readonly handlesQuery = 'transaction.getUserTransactions'

  constructor(private readonly repository: ITransactionRepository) {}

  async execute(
    query: GetUserTransactionsQuery
  ): Promise<Result<PaginatedTransactionsDTO, ApplicationError>> {
    const options = query.options ?? {}

    // Build filter options
    const filters: TransactionFilterOptions = {
      status: options.status,
      transactionType: options.transactionType,
      provider: options.provider,
      minAmountKobo: options.minAmountKobo,
      maxAmountKobo: options.maxAmountKobo,
      startDate: options.startDate,
      endDate: options.endDate,
    }

    // Build sort options
    const sort: TransactionSortOptions | undefined = options.sortField
      ? {
          field: options.sortField,
          direction: options.sortDirection ?? 'desc',
        }
      : undefined

    // Execute query
    const result = await this.repository.findByUserId(query.userId, {
      filters,
      sort,
      page: options.page ?? 1,
      limit: options.limit ?? 20,
    })

    // Map to DTOs
    const transactions: TransactionSummaryDTO[] = result.transactions.map(
      mapTransactionToSummary
    )

    return Result.ok({
      transactions,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
