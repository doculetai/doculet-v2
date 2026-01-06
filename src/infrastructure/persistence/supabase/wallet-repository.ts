/**
 * Wallet Repository (Supabase Implementation)
 *
 * Implements IWalletRepository using Supabase as the data store.
 */

import { Wallet, WalletStatus } from '@/domain/payment/aggregates/wallet'
import { WalletId } from '@/domain/payment/value-objects/wallet-id'
import type {
  IWalletRepository,
  WalletFilterOptions,
  WalletSortOptions,
  PaginatedWallets,
  WalletStats,
} from '@/domain/payment/repositories/wallet-repository'
import { Result } from '@/domain/shared/types'
import { WalletNotFoundError, WalletPersistenceError } from '@/domain/payment/repositories/wallet-repository'
import { WalletMapper, type WalletPersistenceData } from '../mappers/wallet-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'wallets'

export class WalletSupabaseRepository
  extends BaseSupabaseRepository<Wallet>
  implements IWalletRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: WalletId): Promise<Result<Wallet, WalletNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new WalletNotFoundError(id.value))
    }

    const wallet = WalletMapper.toDomain(data as WalletPersistenceData)
    if (!wallet) {
      return Result.fail(new WalletNotFoundError(id.value))
    }

    return Result.ok(wallet)
  }

  async findByUserId(userId: string): Promise<Result<Wallet, WalletNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      return Result.fail(new WalletNotFoundError(`user:${userId}`))
    }

    const wallet = WalletMapper.toDomain(data as WalletPersistenceData)
    if (!wallet) {
      return Result.fail(new WalletNotFoundError(`user:${userId}`))
    }

    return Result.ok(wallet)
  }

  async findAll(options?: {
    filters?: WalletFilterOptions
    sort?: WalletSortOptions
    page?: number
    limit?: number
  }): Promise<PaginatedWallets> {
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
      console.error('findAll wallets error:', error)
      return this.emptyPaginated(page, limit)
    }

    const wallets = (data ?? [])
      .map((row) => WalletMapper.toDomain(row as WalletPersistenceData))
      .filter((w): w is Wallet => w !== null)

    return {
      wallets,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + wallets.length,
    }
  }

  async findLowBalance(thresholdKobo: number, limit: number = 100): Promise<Wallet[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'active')
      .lt('available_balance_kobo', thresholdKobo)
      .order('available_balance_kobo', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findLowBalance error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => WalletMapper.toDomain(row as WalletPersistenceData))
      .filter((w): w is Wallet => w !== null)
  }

  async findFrozen(limit: number = 100): Promise<Wallet[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'frozen')
      .order('frozen_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('findFrozen error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => WalletMapper.toDomain(row as WalletPersistenceData))
      .filter((w): w is Wallet => w !== null)
  }

  async findWithExpiredReservations(): Promise<Wallet[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .gt('reserved_balance_kobo', 0)
      .eq('status', 'active')

    if (error) {
      console.error('findWithExpiredReservations error:', error)
      return []
    }

    // Filter for wallets with expired reservations in application layer
    // since reservation expiry is stored in a JSONB field
    return (data ?? [])
      .map((row) => WalletMapper.toDomain(row as WalletPersistenceData))
      .filter((w): w is Wallet => w !== null)
      .filter((w) => w.reservations.some((r) => r.isExpired()))
  }

  async exists(id: WalletId): Promise<boolean> {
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

  async existsByUserId(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (error) {
      console.error('existsByUserId error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(wallet: Wallet): Promise<Result<void, WalletPersistenceError>> {
    const insertData = WalletMapper.toInsert(wallet)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save wallet error:', error)
      return Result.fail(new WalletPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(wallet)
    return Result.ok(undefined)
  }

  async update(wallet: Wallet): Promise<Result<void, WalletPersistenceError>> {
    const updateData = WalletMapper.toUpdate(wallet)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', wallet.id.value)
      .eq('version', wallet.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update wallet error:', error)
      return Result.fail(new WalletPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new WalletPersistenceError(
          'Wallet was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(wallet)
    return Result.ok(undefined)
  }

  async getStats(): Promise<WalletStats> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, available_balance_kobo, reserved_balance_kobo')

    if (error) {
      console.error('getStats error:', error)
      return {
        totalWallets: 0,
        activeWallets: 0,
        frozenWallets: 0,
        totalBalanceKobo: 0,
        totalReservedKobo: 0,
        averageBalanceKobo: 0,
      }
    }

    interface StatsRow {
      status: WalletStatus
      available_balance_kobo: number
      reserved_balance_kobo: number
    }
    const rows: StatsRow[] = data ?? []

    const totalWallets = rows.length
    const activeWallets = rows.filter((r) => r.status === 'active').length
    const frozenWallets = rows.filter((r) => r.status === 'frozen').length
    const totalBalanceKobo = rows.reduce(
      (sum, r) => sum + (r.available_balance_kobo ?? 0) + (r.reserved_balance_kobo ?? 0),
      0
    )
    const totalReservedKobo = rows.reduce((sum, r) => sum + (r.reserved_balance_kobo ?? 0), 0)

    return {
      totalWallets,
      activeWallets,
      frozenWallets,
      totalBalanceKobo,
      totalReservedKobo,
      averageBalanceKobo: totalWallets > 0 ? Math.round(totalBalanceKobo / totalWallets) : 0,
    }
  }

  async getBalanceByUserId(
    userId: string
  ): Promise<Result<{ available: number; reserved: number; total: number }, WalletNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('available_balance_kobo, reserved_balance_kobo')
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      return Result.fail(new WalletNotFoundError(`user:${userId}`))
    }

    const row = data as { available_balance_kobo: number; reserved_balance_kobo: number }
    const available = row.available_balance_kobo ?? 0
    const reserved = row.reserved_balance_kobo ?? 0

    return Result.ok({
      available,
      reserved,
      total: available + reserved,
    })
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: WalletFilterOptions): any {
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.hasReservations !== undefined) {
      if (filters.hasReservations) {
        query = query.gt('reserved_balance_kobo', 0)
      } else {
        query = query.eq('reserved_balance_kobo', 0)
      }
    }
    if (filters.hasFreeVerifications !== undefined) {
      if (filters.hasFreeVerifications) {
        query = query.lt('free_verification_used', 3) // Assuming max is 3
      } else {
        query = query.gte('free_verification_used', 3)
      }
    }
    if (filters.minBalanceKobo !== undefined) {
      query = query.gte('available_balance_kobo', filters.minBalanceKobo)
    }
    if (filters.maxBalanceKobo !== undefined) {
      query = query.lte('available_balance_kobo', filters.maxBalanceKobo)
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'updatedAt' | 'balance' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      balance: 'available_balance_kobo',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedWallets {
    return { wallets: [], total: 0, page, limit, hasMore: false }
  }
}
