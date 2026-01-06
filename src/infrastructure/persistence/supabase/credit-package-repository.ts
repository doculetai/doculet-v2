/**
 * Credit Package Repository (Supabase Implementation)
 *
 * Implements ICreditPackageRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { CreditPackage } from '@/domain/payment/aggregates/credit-package'
import { CreditPackageId } from '@/domain/payment/value-objects/credit-package-id'
import type { ICreditPackageRepository } from '@/domain/payment/repositories/credit-package-repository'
import {
  CreditPackagePersistenceError,
  type CreditPackageRepositoryError,
} from '@/domain/payment/errors/payment-repository-errors'
import {
  CreditPackageMapper,
  type CreditPackagePersistenceData,
} from '../mappers/credit-package-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'credit_packages'

/**
 * Supabase implementation of Credit Package Repository
 */
export class CreditPackageSupabaseRepository
  extends BaseSupabaseRepository<CreditPackage>
  implements ICreditPackageRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(
    id: CreditPackageId
  ): Promise<Result<CreditPackage | null, CreditPackageRepositoryError>> {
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
        new CreditPackagePersistenceError('query', error.message, { cause: error })
      )
    }

    if (!data) {
      return Result.ok(null)
    }

    const creditPackage = CreditPackageMapper.toDomain(
      data as unknown as CreditPackagePersistenceData
    )
    return Result.ok(creditPackage)
  }

  async findAllActive(): Promise<Result<CreditPackage[], CreditPackageRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false })

    if (error) {
      return Result.fail(
        new CreditPackagePersistenceError('query', error.message, { cause: error })
      )
    }

    const packages = (data ?? [])
      .map((row) =>
        CreditPackageMapper.toDomain(row as unknown as CreditPackagePersistenceData)
      )
      .filter((p): p is CreditPackage => p !== null)

    return Result.ok(packages)
  }

  async findAll(): Promise<Result<CreditPackage[], CreditPackageRepositoryError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return Result.fail(
        new CreditPackagePersistenceError('query', error.message, { cause: error })
      )
    }

    const packages = (data ?? [])
      .map((row) =>
        CreditPackageMapper.toDomain(row as unknown as CreditPackagePersistenceData)
      )
      .filter((p): p is CreditPackage => p !== null)

    return Result.ok(packages)
  }

  async save(creditPackage: CreditPackage): Promise<Result<void, CreditPackageRepositoryError>> {
    try {
      const data = CreditPackageMapper.toPersistence(creditPackage)

      const { error } = await this.client.from(TABLE_NAME).insert(data)

      if (error) {
        return Result.fail(
          new CreditPackagePersistenceError('save', error.message, { cause: error })
        )
      }

      await this.dispatchEvents(creditPackage)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPackagePersistenceError(
          'save',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }

  async update(creditPackage: CreditPackage): Promise<Result<void, CreditPackageRepositoryError>> {
    try {
      const data = CreditPackageMapper.toPersistence(creditPackage)

      const { error } = await this.client
        .from(TABLE_NAME)
        .update(data)
        .eq('id', creditPackage.id.value)
        .eq('version', creditPackage.version - 1) // Optimistic locking

      if (error) {
        return Result.fail(
          new CreditPackagePersistenceError('update', error.message, { cause: error })
        )
      }

      await this.dispatchEvents(creditPackage)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPackagePersistenceError(
          'update',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }

  async delete(id: CreditPackageId): Promise<Result<void, CreditPackageRepositoryError>> {
    try {
      // Soft delete: mark as inactive instead of deleting
      const { error } = await this.client
        .from(TABLE_NAME)
        .update({ is_active: false })
        .eq('id', id.value)

      if (error) {
        return Result.fail(
          new CreditPackagePersistenceError('delete', error.message, { cause: error })
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CreditPackagePersistenceError(
          'delete',
          error instanceof Error ? error.message : 'Unknown error',
          { cause: error }
        )
      )
    }
  }
}

