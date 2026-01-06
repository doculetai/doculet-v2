/**
 * Credit Repository (Supabase Implementation)
 *
 * Implements ICreditRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { Credit } from '@/domain/payment/aggregates/credit'
import { CreditId } from '@/domain/payment/value-objects/credit-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ICreditRepository } from '@/domain/payment/repositories/credit-repository'
import {
  CreditPersistenceError,
  type CreditRepositoryError,
} from '@/domain/payment/errors/payment-repository-errors'
import {
  CreditMapper,
  type CreditPersistenceData,
} from '../mappers/credit-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'credits'

/**
 * Supabase implementation of Credit Repository
 */
export class CreditSupabaseRepository
  extends BaseSupabaseRepository<Credit>
  implements ICreditRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: CreditId): Promise<Result<Credit | null, CreditRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.ok(null)
      }
      return Result.fail(
        new CreditPersistenceError('query', error.message, { cause: error })
      )
    }

    if (!data) {
      return Result.ok(null)
    }

    const credit = CreditMapper.toDomain(data as unknown as CreditPersistenceData)
    return Result.ok(credit)
  }

  async findByUserId(userId: UserId): Promise<Result<Credit[], CreditRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId.value)
      .order('purchased_at', { ascending: false })

    if (error) {
      return Result.fail(
        new CreditPersistenceError('query', error.message, { cause: error })
      )
    }

    const credits = (data ?? [])
      .map((row) => CreditMapper.toDomain(row as unknown as CreditPersistenceData))
      .filter((c): c is Credit => c !== null)

    return Result.ok(credits)
  }

  async findActiveByUserId(userId: UserId): Promise<Result<Credit[], CreditRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId.value)
      .eq('status', 'active')
      .order('purchased_at', { ascending: true }) // FIFO order

    if (error) {
      return Result.fail(
        new CreditPersistenceError('query', error.message, { cause: error })
      )
    }

    const credits = (data ?? [])
      .map((row) => CreditMapper.toDomain(row as unknown as CreditPersistenceData))
      .filter((c): c is Credit => c !== null)
      .filter((c) => !c.isExpired()) // Additional check for expiration

    return Result.ok(credits)
  }

  async findExpiringBefore(date: Date, limit: number): Promise<Result<Credit[], CreditRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'active')
      .not('expires_at', 'is', null)
      .lte('expires_at', date.toISOString())
      .order('expires_at', { ascending: true })
      .limit(limit)

    if (error) {
      return Result.fail(
        new CreditPersistenceError('query', error.message, { cause: error })
      )
    }

    const credits = (data ?? [])
      .map((row) => CreditMapper.toDomain(row as unknown as CreditPersistenceData))
      .filter((c): c is Credit => c !== null)

    return Result.ok(credits)
  }

  async findOldestActiveByUserId(
    userId: UserId,
    limit: number
  ): Promise<Result<Credit[], CreditRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId.value)
      .eq('status', 'active')
      .order('purchased_at', { ascending: true }) // FIFO: oldest first
      .limit(limit)

    if (error) {
      return Result.fail(
        new CreditPersistenceError('query', error.message, { cause: error })
      )
    }

    const credits = (data ?? [])
      .map((row) => CreditMapper.toDomain(row as unknown as CreditPersistenceData))
      .filter((c): c is Credit => c !== null)
      .filter((c) => !c.isExpired()) // Additional check

    return Result.ok(credits)
  }

  async save(credit: Credit): Promise<Result<void, CreditRepositoryError>> {
    try {
      const data = CreditMapper.toPersistence(credit)

      const { error } = await this.client.from(TABLE_NAME).insert(data)

      if (error) {
        return Result.fail(
          new CreditPersistenceError('save', error.message, { cause: error })
        )
      }

      await this.dispatchEvents(credit)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPersistenceError(
          'save',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }

  async update(credit: Credit): Promise<Result<void, CreditRepositoryError>> {
    try {
      const data = CreditMapper.toPersistence(credit)

      const { error } = await this.client
        .from(TABLE_NAME)
        .update(data)
        .eq('id', credit.id.value)
        .eq('version', credit.version - 1) // Optimistic locking

      if (error) {
        return Result.fail(
          new CreditPersistenceError('update', error.message, { cause: error })
        )
      }

      await this.dispatchEvents(credit)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPersistenceError(
          'update',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }

  async delete(id: CreditId): Promise<Result<void, CreditRepositoryError>> {
    try {
      // Soft delete: mark as deleted (if we add a deleted_at column)
      // For now, we'll just delete the record
      const { error } = await this.client.from(TABLE_NAME).delete().eq('id', id.value)

      if (error) {
        return Result.fail(
          new CreditPersistenceError('delete', error.message, { cause: error })
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPersistenceError(
          'delete',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }
}

