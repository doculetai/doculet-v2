/**
 * Bank Account Repository (Supabase Implementation)
 *
 * Implements IBankAccountRepository using Supabase as the data store.
 */

import { BankAccount } from '@/domain/banking/aggregates/bank-account'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import { MonoAccountId } from '@/domain/banking/value-objects/mono-account-id'
import type {
  IBankAccountRepository,
  BankAccountFilterOptions,
  BankAccountSortOptions,
  PaginatedBankAccounts,
  BankAccountNotFoundError,
  BankAccountPersistenceError,
} from '@/domain/banking/repositories/bank-account-repository'
import {
  BankAccountNotFoundError as NotFoundError,
  BankAccountPersistenceError as PersistenceError,
} from '@/domain/banking/repositories/bank-account-repository'
import { Result } from '@/domain/shared/types'
import { BankAccountMapper, type BankAccountPersistenceData } from '../mappers/bank-account-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'bank_accounts'

export class BankAccountSupabaseRepository
  extends BaseSupabaseRepository<BankAccount>
  implements IBankAccountRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: BankAccountId): Promise<Result<BankAccount, BankAccountNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(id.value))
    }

    const account = BankAccountMapper.toDomain(data as unknown as BankAccountPersistenceData)
    if (!account) {
      return Result.fail(new NotFoundError(id.value))
    }

    return Result.ok(account)
  }

  async findByMonoAccountId(
    monoAccountId: MonoAccountId,
    userId: string
  ): Promise<Result<BankAccount, BankAccountNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('mono_account_id', monoAccountId.value)
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      return Result.fail(new NotFoundError(`mono:${monoAccountId.value}`))
    }

    const account = BankAccountMapper.toDomain(data as unknown as BankAccountPersistenceData)
    if (!account) {
      return Result.fail(new NotFoundError(`mono:${monoAccountId.value}`))
    }

    return Result.ok(account)
  }

  async findByUserId(
    userId: string,
    options?: {
      filters?: BankAccountFilterOptions
      sort?: BankAccountSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedBankAccounts> {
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
      console.error('findByUserId bank accounts error:', error)
      return this.emptyPaginated(page, limit)
    }

    const accounts = (data ?? [])
      .map((row) => BankAccountMapper.toDomain(row as unknown as BankAccountPersistenceData))
      .filter((a): a is BankAccount => a !== null)

    return {
      accounts,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + accounts.length,
    }
  }

  async findNeedingReauth(limit: number = 100): Promise<BankAccount[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'reauth_required')
      .order('updated_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findNeedingReauth error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => BankAccountMapper.toDomain(row as unknown as BankAccountPersistenceData))
      .filter((a): a is BankAccount => a !== null)
  }

  async findActiveByUserId(userId: string): Promise<BankAccount[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('findActiveByUserId error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => BankAccountMapper.toDomain(row as unknown as BankAccountPersistenceData))
      .filter((a): a is BankAccount => a !== null)
  }

  async hasActiveAccount(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'active')

    if (error) {
      console.error('hasActiveAccount error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async exists(id: BankAccountId): Promise<boolean> {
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

  async existsByMonoAccountId(monoAccountId: MonoAccountId, userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('mono_account_id', monoAccountId.value)
      .eq('user_id', userId)

    if (error) {
      console.error('existsByMonoAccountId error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(account: BankAccount): Promise<Result<void, BankAccountPersistenceError>> {
    const insertData = BankAccountMapper.toInsert(account)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save bank account error:', error)
      return Result.fail(new PersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(account)
    return Result.ok(undefined)
  }

  async update(account: BankAccount): Promise<Result<void, BankAccountPersistenceError>> {
    const updateData = BankAccountMapper.toUpdate(account)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', account.id.value)
      .eq('version', account.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update bank account error:', error)
      return Result.fail(new PersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new PersistenceError(
          'Bank account was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(account)
    return Result.ok(undefined)
  }

  async delete(id: BankAccountId): Promise<Result<void, BankAccountPersistenceError>> {
    // Soft delete by setting status to disconnected
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({
        status: 'disconnected',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id.value)

    if (error) {
      console.error('delete bank account error:', error)
      return Result.fail(new PersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByUser(userId: string, filters?: BankAccountFilterOptions): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByUser error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStatsByUser(userId: string): Promise<{
    total: number
    active: number
    disconnected: number
    needsReauth: number
    totalStatements: number
  }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')
      .eq('user_id', userId)

    if (error) {
      console.error('getStatsByUser error:', error)
      return {
        total: 0,
        active: 0,
        disconnected: 0,
        needsReauth: 0,
        totalStatements: 0,
      }
    }

    const rows: { status: string }[] = data ?? []
    const total = rows.length
    const active = rows.filter((r) => r.status === 'active').length
    const disconnected = rows.filter((r) => r.status === 'disconnected').length
    const needsReauth = rows.filter((r) => r.status === 'reauth_required').length

    // Note: totalStatements would require joining with bank_statements table
    // For now, we return 0 - can be enhanced later
    return {
      total,
      active,
      disconnected,
      needsReauth,
      totalStatements: 0,
    }
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: BankAccountFilterOptions): any {
    if (filters.userId) {
      query = query.eq('user_id', filters.userId)
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.bankCode) {
      query = query.eq('bank_code', filters.bankCode)
    }
    if (filters.currency) {
      query = query.eq('currency', filters.currency)
    }
    if (filters.needsReauth) {
      query = query.eq('status', 'reauth_required')
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'lastSyncedAt' | 'bankName' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      lastSyncedAt: 'last_synced_at',
      bankName: 'bank_name',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedBankAccounts {
    return { accounts: [], total: 0, page, limit, hasMore: false }
  }
}
