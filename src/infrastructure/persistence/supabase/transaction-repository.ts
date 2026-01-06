/**
 * Transaction Repository (Supabase Implementation)
 *
 * Implements ITransactionRepository using Supabase as the data store.
 */

import { Transaction } from '@/domain/payment/aggregates/transaction'
import { TransactionId } from '@/domain/payment/value-objects/transaction-id'
import { TransactionStatusType } from '@/domain/payment/value-objects/transaction-status'
import type {
  ITransactionRepository,
  TransactionFilterOptions,
  TransactionSortOptions,
  PaginatedTransactions,
  TransactionStats,
  DailyTransactionStats,
} from '@/domain/payment/repositories/transaction-repository'
import { Result } from '@/domain/shared/types'
import { TransactionNotFoundError, TransactionPersistenceError } from '@/domain/payment/repositories/transaction-repository'
import { TransactionMapper, type TransactionPersistenceData } from '../mappers/transaction-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'transactions'

export class TransactionSupabaseRepository
  extends BaseSupabaseRepository<Transaction>
  implements ITransactionRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: TransactionId): Promise<Result<Transaction, TransactionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new TransactionNotFoundError(id.value))
    }

    const transaction = TransactionMapper.toDomain(data as TransactionPersistenceData)
    if (!transaction) {
      return Result.fail(new TransactionNotFoundError(id.value))
    }

    return Result.ok(transaction)
  }

  async findByReference(reference: string): Promise<Result<Transaction, TransactionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('reference', reference)
      .single()

    if (error || !data) {
      return Result.fail(new TransactionNotFoundError(`ref:${reference}`))
    }

    const transaction = TransactionMapper.toDomain(data as TransactionPersistenceData)
    if (!transaction) {
      return Result.fail(new TransactionNotFoundError(`ref:${reference}`))
    }

    return Result.ok(transaction)
  }

  async findByProviderReference(
    providerReference: string
  ): Promise<Result<Transaction, TransactionNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('provider_reference', providerReference)
      .single()

    if (error || !data) {
      return Result.fail(new TransactionNotFoundError(`provider:${providerReference}`))
    }

    const transaction = TransactionMapper.toDomain(data as TransactionPersistenceData)
    if (!transaction) {
      return Result.fail(new TransactionNotFoundError(`provider:${providerReference}`))
    }

    return Result.ok(transaction)
  }

  async findByUserId(
    userId: string,
    options?: {
      filters?: TransactionFilterOptions
      sort?: TransactionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedTransactions> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('user_id', userId)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByUserId transactions error:', error)
      return this.emptyPaginated(page, limit)
    }

    const transactions = (data ?? [])
      .map((row) => TransactionMapper.toDomain(row as TransactionPersistenceData))
      .filter((t): t is Transaction => t !== null)

    return {
      transactions,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + transactions.length,
    }
  }

  async findByWalletId(
    walletId: string,
    options?: {
      filters?: TransactionFilterOptions
      sort?: TransactionSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedTransactions> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('wallet_id', walletId)

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByWalletId transactions error:', error)
      return this.emptyPaginated(page, limit)
    }

    const transactions = (data ?? [])
      .map((row) => TransactionMapper.toDomain(row as TransactionPersistenceData))
      .filter((t): t is Transaction => t !== null)

    return {
      transactions,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + transactions.length,
    }
  }

  async findAll(options?: {
    filters?: TransactionFilterOptions
    sort?: TransactionSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedTransactions> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })

    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findAll transactions error:', error)
      return this.emptyPaginated(page, limit)
    }

    const transactions = (data ?? [])
      .map((row) => TransactionMapper.toDomain(row as TransactionPersistenceData))
      .filter((t): t is Transaction => t !== null)

    return {
      transactions,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + transactions.length,
    }
  }

  async findExpired(): Promise<Transaction[]> {
    const now = new Date().toISOString()
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'pending')
      .lt('expires_at', now)
      .order('expires_at', { ascending: true })
      .limit(100)

    if (error) {
      console.error('findExpired error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => TransactionMapper.toDomain(row as TransactionPersistenceData))
      .filter((t): t is Transaction => t !== null)
  }

  async findRecentByUserId(userId: string, limit: number = 10): Promise<Transaction[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('findRecentByUserId error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => TransactionMapper.toDomain(row as TransactionPersistenceData))
      .filter((t): t is Transaction => t !== null)
  }

  async exists(id: TransactionId): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async existsByReference(reference: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('reference', reference)

    if (error) {
      console.error('existsByReference error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(transaction: Transaction): Promise<Result<void, TransactionPersistenceError>> {
    const insertData = TransactionMapper.toInsert(transaction)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save transaction error:', error)
      return Result.fail(new TransactionPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(transaction)
    return Result.ok(undefined)
  }

  async update(transaction: Transaction): Promise<Result<void, TransactionPersistenceError>> {
    const updateData = TransactionMapper.toUpdate(transaction)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', transaction.id.value)
      .eq('version', transaction.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update transaction error:', error)
      return Result.fail(new TransactionPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new TransactionPersistenceError(
          'Transaction was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(transaction)
    return Result.ok(undefined)
  }

  async getStatsByUserId(
    userId: string,
    dateRange?: { start: Date; end: Date }
  ): Promise<TransactionStats> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('status, transaction_type, amount_kobo')
      .eq('user_id', userId)

    if (dateRange) {
      builder = builder
        .gte('created_at', dateRange.start.toISOString())
        .lte('created_at', dateRange.end.toISOString())
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (builder as any)

    if (error) {
      console.error('getStatsByUserId error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async getStats(dateRange?: { start: Date; end: Date }): Promise<TransactionStats> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('status, transaction_type, amount_kobo')

    if (dateRange) {
      builder = builder
        .gte('created_at', dateRange.start.toISOString())
        .lte('created_at', dateRange.end.toISOString())
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (builder as any)

    if (error) {
      console.error('getStats error:', error)
      return this.emptyStats()
    }

    return this.calculateStats(data ?? [])
  }

  async getDailyStats(dateRange: { start: Date; end: Date }): Promise<DailyTransactionStats[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, amount_kobo, created_at')
      .gte('created_at', dateRange.start.toISOString())
      .lte('created_at', dateRange.end.toISOString())
      .order('created_at', { ascending: true })

    if (error) {
      console.error('getDailyStats error:', error)
      return []
    }

    // Group by date
    const dailyMap = new Map<string, DailyTransactionStats>()

    for (const row of data ?? []) {
      const date = new Date(row.created_at).toISOString().split('T')[0] ?? ''
      const existing = dailyMap.get(date) ?? {
        date,
        count: 0,
        amountKobo: 0,
        completedCount: 0,
        failedCount: 0,
      }

      existing.count += 1
      existing.amountKobo += row.amount_kobo ?? 0

      if (row.status === 'completed') {
        existing.completedCount += 1
      } else if (row.status === 'failed') {
        existing.failedCount += 1
      }

      dailyMap.set(date, existing)
    }

    return Array.from(dailyMap.values())
  }

  async countByStatus(userId?: string): Promise<Record<TransactionStatusType, number>> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('status')

    if (userId) {
      builder = builder.eq('user_id', userId)
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (builder as any)

    const counts: Record<TransactionStatusType, number> = {
      pending: 0,
      completed: 0,
      failed: 0,
      refunded: 0,
      cancelled: 0,
    }

    if (error) {
      console.error('countByStatus error:', error)
      return counts
    }

    for (const row of data ?? []) {
      const status = row.status as TransactionStatusType
      if (status in counts) {
        counts[status] += 1
      }
    }

    return counts
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: TransactionFilterOptions): any {
    if (filters.userId) {
      query = query.eq('user_id', filters.userId)
    }
    if (filters.walletId) {
      query = query.eq('wallet_id', filters.walletId)
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.transactionType) {
      if (Array.isArray(filters.transactionType)) {
        query = query.in('transaction_type', filters.transactionType)
      } else {
        query = query.eq('transaction_type', filters.transactionType)
      }
    }
    if (filters.provider) {
      if (Array.isArray(filters.provider)) {
        query = query.in('provider', filters.provider)
      } else {
        query = query.eq('provider', filters.provider)
      }
    }
    if (filters.minAmountKobo !== undefined) {
      query = query.gte('amount_kobo', filters.minAmountKobo)
    }
    if (filters.maxAmountKobo !== undefined) {
      query = query.lte('amount_kobo', filters.maxAmountKobo)
    }
    if (filters.startDate) {
      query = query.gte('created_at', filters.startDate.toISOString())
    }
    if (filters.endDate) {
      query = query.lte('created_at', filters.endDate.toISOString())
    }
    if (filters.isExpired !== undefined) {
      const now = new Date().toISOString()
      if (filters.isExpired) {
        query = query.eq('status', 'pending').lt('expires_at', now)
      } else {
        query = query.or(`expires_at.is.null,expires_at.gte.${now}`)
      }
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'completedAt' | 'amount' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      completedAt: 'completed_at',
      amount: 'amount_kobo',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedTransactions {
    return { transactions: [], total: 0, page, limit, hasMore: false }
  }

  private emptyStats(): TransactionStats {
    return {
      totalTransactions: 0,
      totalAmountKobo: 0,
      completedCount: 0,
      completedAmountKobo: 0,
      failedCount: 0,
      refundedCount: 0,
      refundedAmountKobo: 0,
      pendingCount: 0,
      pendingAmountKobo: 0,
    }
  }

  private calculateStats(
    rows: Array<{ status: string; transaction_type: string; amount_kobo: number }>
  ): TransactionStats {
    const stats: TransactionStats = {
      totalTransactions: rows.length,
      totalAmountKobo: 0,
      completedCount: 0,
      completedAmountKobo: 0,
      failedCount: 0,
      refundedCount: 0,
      refundedAmountKobo: 0,
      pendingCount: 0,
      pendingAmountKobo: 0,
    }

    for (const row of rows) {
      const amount = row.amount_kobo ?? 0
      stats.totalAmountKobo += amount

      switch (row.status) {
        case 'completed':
          stats.completedCount += 1
          stats.completedAmountKobo += amount
          break
        case 'failed':
          stats.failedCount += 1
          break
        case 'refunded':
          stats.refundedCount += 1
          stats.refundedAmountKobo += amount
          break
        case 'pending':
          stats.pendingCount += 1
          stats.pendingAmountKobo += amount
          break
      }
    }

    return stats
  }
}
