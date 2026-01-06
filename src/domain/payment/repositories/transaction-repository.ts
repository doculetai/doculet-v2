/**
 * Transaction Repository Interface
 *
 * Defines the contract for Transaction persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Transaction, PaymentProvider } from '../aggregates/transaction'
import { TransactionId } from '../value-objects/transaction-id'
import { TransactionStatusType } from '../value-objects/transaction-status'
import { TransactionTypeValue } from '../value-objects/transaction-type'

export interface TransactionFilterOptions {
  userId?: string
  walletId?: string
  status?: TransactionStatusType | TransactionStatusType[]
  transactionType?: TransactionTypeValue | TransactionTypeValue[]
  provider?: PaymentProvider | PaymentProvider[]
  minAmountKobo?: number
  maxAmountKobo?: number
  startDate?: Date
  endDate?: Date
  isExpired?: boolean
}

export interface TransactionSortOptions {
  field: 'createdAt' | 'completedAt' | 'amount' | 'status'
  direction: 'asc' | 'desc'
}

export interface PaginatedTransactions {
  transactions: Transaction[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface TransactionStats {
  totalTransactions: number
  totalAmountKobo: number
  completedCount: number
  completedAmountKobo: number
  failedCount: number
  refundedCount: number
  refundedAmountKobo: number
  pendingCount: number
  pendingAmountKobo: number
}

export interface DailyTransactionStats {
  date: string
  count: number
  amountKobo: number
  completedCount: number
  failedCount: number
}

export class TransactionNotFoundError extends NotFoundError {
  constructor(identifier: string) {
    super('Transaction', identifier)
  }
}

export class TransactionPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface ITransactionRepository {
  /**
   * Find a transaction by ID
   */
  findById(id: TransactionId): Promise<Result<Transaction, TransactionNotFoundError>>

  /**
   * Find a transaction by reference
   */
  findByReference(reference: string): Promise<Result<Transaction, TransactionNotFoundError>>

  /**
   * Find a transaction by provider reference
   */
  findByProviderReference(providerReference: string): Promise<Result<Transaction, TransactionNotFoundError>>

  /**
   * Find transactions for a user
   */
  findByUserId(
    userId: string,
    options?: {
      filters?: TransactionFilterOptions
      sort?: TransactionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedTransactions>

  /**
   * Find transactions for a wallet
   */
  findByWalletId(
    walletId: string,
    options?: {
      filters?: TransactionFilterOptions
      sort?: TransactionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedTransactions>

  /**
   * Find all transactions (admin)
   */
  findAll(options?: {
    filters?: TransactionFilterOptions
    sort?: TransactionSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedTransactions>

  /**
   * Find pending transactions that should be expired
   */
  findExpired(): Promise<Transaction[]>

  /**
   * Find recent transactions for a user
   */
  findRecentByUserId(userId: string, limit?: number): Promise<Transaction[]>

  /**
   * Check if transaction exists
   */
  exists(id: TransactionId): Promise<boolean>

  /**
   * Check if reference already exists
   */
  existsByReference(reference: string): Promise<boolean>

  /**
   * Save a new transaction
   */
  save(transaction: Transaction): Promise<Result<void, TransactionPersistenceError>>

  /**
   * Update an existing transaction
   */
  update(transaction: Transaction): Promise<Result<void, TransactionPersistenceError>>

  /**
   * Get transaction statistics for a user
   */
  getStatsByUserId(userId: string, dateRange?: { start: Date; end: Date }): Promise<TransactionStats>

  /**
   * Get overall transaction statistics (admin)
   */
  getStats(dateRange?: { start: Date; end: Date }): Promise<TransactionStats>

  /**
   * Get daily transaction statistics
   */
  getDailyStats(dateRange: { start: Date; end: Date }): Promise<DailyTransactionStats[]>

  /**
   * Count transactions by status
   */
  countByStatus(userId?: string): Promise<Record<TransactionStatusType, number>>
}
