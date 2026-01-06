/**
 * Identity Verification Supabase Repository
 *
 * Implements IIdentityVerificationRepository using Supabase as the data store.
 */

import type {
  IIdentityVerificationRepository,
  FindVerificationsQuery,
  PaginatedResult,
  VerificationStatistics,
} from '@/domain/identity/repositories'
import { IdentityVerification } from '@/domain/identity'
import { IdentityVerificationId } from '@/domain/identity/value-objects/identity-verification-id'
import type { IdentityVerificationStatusType } from '@/domain/identity/value-objects/verification-status'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import { IdentityVerificationMapper, type IdentityVerificationPersistenceData } from '../mappers/identity-verification-mapper'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'identity_verifications'

/**
 * Supabase implementation of IIdentityVerificationRepository
 */
export class IdentityVerificationSupabaseRepository
  extends BaseSupabaseRepository<IdentityVerification>
  implements IIdentityVerificationRepository
{
  constructor(client: SupabaseServerClient | SupabaseAdminClient, eventDispatcher?: IEventDispatcher) {
    super(client, eventDispatcher)
  }

  async findById(id: IdentityVerificationId): Promise<IdentityVerification | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Not found
      }
      this.handleError(error, 'findById')
    }

    return data ? IdentityVerificationMapper.toDomain(data as IdentityVerificationPersistenceData) : null
  }

  async findByUserId(userId: string): Promise<IdentityVerification | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null
      }
      this.handleError(error, 'findByUserId')
    }

    return data ? IdentityVerificationMapper.toDomain(data as IdentityVerificationPersistenceData) : null
  }

  async findAllByUserId(userId: string): Promise<IdentityVerification[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      this.handleError(error, 'findAllByUserId')
    }

    if (!data) return []

    return (data as IdentityVerificationPersistenceData[])
      .map((row) => IdentityVerificationMapper.toDomain(row))
      .filter((v): v is IdentityVerification => v !== null)
  }

  async findLatestCompletedByUserId(userId: string): Promise<IdentityVerification | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .order('verified_at', { ascending: false })
      .limit(1)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null
      }
      this.handleError(error, 'findLatestCompletedByUserId')
    }

    return data ? IdentityVerificationMapper.toDomain(data as IdentityVerificationPersistenceData) : null
  }

  async findMany(query: FindVerificationsQuery): Promise<PaginatedResult<IdentityVerification>> {
    let builder = this.client.from(TABLE_NAME).select('*', { count: 'exact' })

    // Apply filters
    if (query.userId) {
      builder = builder.eq('user_id', query.userId)
    }

    if (query.status) {
      if (Array.isArray(query.status)) {
        builder = builder.in('status', query.status)
      } else {
        builder = builder.eq('status', query.status)
      }
    }

    if (query.verificationType) {
      builder = builder.eq('verification_type', query.verificationType)
    }

    if (query.createdAfter) {
      builder = builder.gte('created_at', query.createdAfter.toISOString())
    }

    if (query.createdBefore) {
      builder = builder.lte('created_at', query.createdBefore.toISOString())
    }

    // Pagination
    const limit = query.limit ?? 20
    const offset = query.offset ?? 0

    builder = builder.order('created_at', { ascending: false }).range(offset, offset + limit - 1)

    const { data, error, count } = await builder

    if (error) {
      this.handleError(error, 'findMany')
    }

    const items = ((data ?? []) as IdentityVerificationPersistenceData[])
      .map((row) => IdentityVerificationMapper.toDomain(row))
      .filter((v): v is IdentityVerification => v !== null)

    const total = count ?? 0

    return {
      items,
      total,
      hasMore: offset + items.length < total,
    }
  }

  async findExpired(before: Date): Promise<IdentityVerification[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .in('status', ['pending', 'in_progress', 'bvn_verified', 'nin_verified', 'face_verified'])
      .lt('expires_at', before.toISOString())

    if (error) {
      this.handleError(error, 'findExpired')
    }

    if (!data) return []

    return (data as IdentityVerificationPersistenceData[])
      .map((row) => IdentityVerificationMapper.toDomain(row))
      .filter((v): v is IdentityVerification => v !== null)
  }

  async hasPendingVerification(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .in('status', ['pending', 'in_progress', 'bvn_verified', 'nin_verified', 'face_verified'])

    if (error) {
      this.handleError(error, 'hasPendingVerification')
    }

    return (count ?? 0) > 0
  }

  async hasCompletedVerification(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('status', 'completed')

    if (error) {
      this.handleError(error, 'hasCompletedVerification')
    }

    return (count ?? 0) > 0
  }

  async save(verification: IdentityVerification): Promise<void> {
    const row = IdentityVerificationMapper.toInsert(verification)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(row)

    if (error) {
      this.handleError(error, 'save')
    }

    await this.dispatchEvents(verification)
  }

  async update(verification: IdentityVerification): Promise<void> {
    const row = IdentityVerificationMapper.toUpdate(verification)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(row)
      .eq('id', verification.id.value)
      .eq('version', verification.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      this.handleError(error, 'update')
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      throw new Error(
        'Identity verification was modified by another operation. Please refresh and try again.'
      )
    }

    await this.dispatchEvents(verification)
  }

  async delete(id: IdentityVerificationId): Promise<void> {
    // Soft delete - mark as expired
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({ status: 'expired', updated_at: new Date().toISOString() })
      .eq('id', id.value)

    if (error) {
      this.handleError(error, 'delete')
    }
  }

  async countByStatus(status: IdentityVerificationStatusType): Promise<number> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('status', status)

    if (error) {
      this.handleError(error, 'countByStatus')
    }

    return count ?? 0
  }

  async getStatistics(startDate: Date, endDate: Date): Promise<VerificationStatistics> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('status, verification_type, created_at, verified_at')
      .gte('created_at', startDate.toISOString())
      .lte('created_at', endDate.toISOString())

    if (error) {
      this.handleError(error, 'getStatistics')
    }

    const rows = (data ?? []) as Array<{
      status: string
      verification_type: string
      created_at: string
      verified_at: string | null
    }>

    const total = rows.length
    const completed = rows.filter((r) => r.status === 'completed').length
    const failed = rows.filter((r) => r.status === 'failed').length
    const pending = rows.filter((r) =>
      ['pending', 'in_progress', 'bvn_verified', 'nin_verified', 'face_verified'].includes(r.status)
    ).length

    // Calculate average completion time
    let totalCompletionTimeMs = 0
    let completedWithTime = 0

    for (const row of rows) {
      if (row.status === 'completed' && row.verified_at) {
        const createdAt = new Date(row.created_at).getTime()
        const verifiedAt = new Date(row.verified_at).getTime()
        totalCompletionTimeMs += verifiedAt - createdAt
        completedWithTime++
      }
    }

    // Count by type
    const byType: Record<string, number> = {}
    for (const row of rows) {
      byType[row.verification_type] = (byType[row.verification_type] ?? 0) + 1
    }

    return {
      total,
      completed,
      failed,
      pending,
      averageCompletionTimeMs: completedWithTime > 0 ? totalCompletionTimeMs / completedWithTime : null,
      successRate: total > 0 ? (completed / total) * 100 : 0,
      byType,
    }
  }
}
