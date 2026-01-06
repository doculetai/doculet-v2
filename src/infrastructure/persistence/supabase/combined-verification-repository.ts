/**
 * Combined Verification Repository (Supabase Implementation)
 *
 * Implements ICombinedVerificationRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { CombinedVerification } from '@/domain/verification/aggregates/combined-verification'
import { CombinedVerificationId } from '@/domain/verification/value-objects/combined-verification-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import {
  type ICombinedVerificationRepository,
  CombinedVerificationNotFoundError,
  CombinedVerificationPersistenceError,
} from '@/domain/verification/repositories/combined-verification-repository'
import {
  CombinedVerificationMapper,
  type CombinedVerificationPersistenceData,
} from '../mappers/combined-verification-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'combined_verifications'

/**
 * Supabase implementation of Combined Verification Repository
 */
export class CombinedVerificationSupabaseRepository
  extends BaseSupabaseRepository<CombinedVerification>
  implements ICombinedVerificationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(
    id: CombinedVerificationId
  ): Promise<Result<CombinedVerification, CombinedVerificationNotFoundError>> {
    const { data, error } = await (this.client as any)
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(new CombinedVerificationNotFoundError(id.value))
      }
      this.handleError(error, 'findById')
    }

    if (!data) {
      return Result.fail(new CombinedVerificationNotFoundError(id.value))
    }

    const verification = CombinedVerificationMapper.toDomain(
      data as unknown as CombinedVerificationPersistenceData
    )

    if (!verification) {
      return Result.fail(new CombinedVerificationNotFoundError(id.value))
    }

    return Result.ok(verification)
  }

  async findByStudentId(
    studentId: UserId
  ): Promise<Result<CombinedVerification, CombinedVerificationNotFoundError>> {
    const { data, error } = await (this.client as any)
      .from(TABLE_NAME)
      .select('*')
      .eq('student_id', studentId.value)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return Result.fail(
          new CombinedVerificationNotFoundError(`student:${studentId.value}`)
        )
      }
      this.handleError(error, 'findByStudentId')
    }

    if (!data) {
      return Result.fail(
        new CombinedVerificationNotFoundError(`student:${studentId.value}`)
      )
    }

    const verification = CombinedVerificationMapper.toDomain(
      data as unknown as CombinedVerificationPersistenceData
    )

    if (!verification) {
      return Result.fail(
        new CombinedVerificationNotFoundError(`student:${studentId.value}`)
      )
    }

    return Result.ok(verification)
  }

  async existsByStudentId(studentId: UserId): Promise<boolean> {
    const { data, error } = await (this.client as any)
      .from(TABLE_NAME)
      .select('id')
      .eq('student_id', studentId.value)
      .limit(1)
      .single()

    if (error) {
      return false
    }

    return !!data
  }

  async save(
    verification: CombinedVerification
  ): Promise<Result<void, CombinedVerificationPersistenceError>> {
    try {
      const persistenceData = CombinedVerificationMapper.toPersistence(verification)

      const { error } = await (this.client as any).from(TABLE_NAME).insert(persistenceData)

      if (error) {
        return Result.fail(
          new CombinedVerificationPersistenceError(
            `Failed to save combined verification: ${error.message}`,
            error
          )
        )
      }

      // Dispatch domain events
      await this.dispatchEvents(verification)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CombinedVerificationPersistenceError(
          `Failed to save combined verification: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error
        )
      )
    }
  }

  async update(
    verification: CombinedVerification
  ): Promise<Result<void, CombinedVerificationPersistenceError>> {
    try {
      const persistenceData = CombinedVerificationMapper.toPersistence(verification)

      const { error, data: updateResult } = await (this.client as any)
        .from(TABLE_NAME)
        .update(persistenceData)
        .eq('id', verification.id.value)
        .eq('version', verification.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(
          new CombinedVerificationPersistenceError(
            `Failed to update combined verification: ${error.message}`,
            error
          )
        )
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new CombinedVerificationPersistenceError(
            'Combined verification was modified by another operation. Please refresh and try again.'
          )
        )
      }

      // Dispatch domain events
      await this.dispatchEvents(verification)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CombinedVerificationPersistenceError(
          `Failed to update combined verification: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error
        )
      )
    }
  }

  async delete(
    id: CombinedVerificationId
  ): Promise<Result<void, CombinedVerificationPersistenceError>> {
    try {
      const { error } = await (this.client as any).from(TABLE_NAME).delete().eq('id', id.value)

      if (error) {
        return Result.fail(
          new CombinedVerificationPersistenceError(
            `Failed to delete combined verification: ${error.message}`,
            error
          )
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new CombinedVerificationPersistenceError(
          `Failed to delete combined verification: ${error instanceof Error ? error.message : 'Unknown error'}`,
          error
        )
      )
    }
  }
}

