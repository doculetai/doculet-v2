/**
 * Sponsorship Repository (Supabase Implementation)
 *
 * Implements ISponsorshipRepository using Supabase as the data store.
 */

import { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type {
  ISponsorshipRepository,
  SponsorshipFilterOptions,
  SponsorshipSortOptions,
  PaginatedSponsorships,
} from '@/domain/sponsorship/repositories/sponsorship-repository'
import { Result } from '@/domain/shared/types'
import { SponsorshipNotFoundError, SponsorshipPersistenceError } from '@/domain/sponsorship/repositories/sponsorship-repository'
import { SponsorshipMapper, type SponsorshipPersistenceData } from '../mappers/sponsorship-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'sponsorships'

export class SponsorshipSupabaseRepository
  extends BaseSupabaseRepository<Sponsorship>
  implements ISponsorshipRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: SponsorshipId): Promise<Result<Sponsorship, SponsorshipNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new SponsorshipNotFoundError(id.value))
    }

    const sponsorship = SponsorshipMapper.toDomain(data as unknown as SponsorshipPersistenceData)
    if (!sponsorship) {
      return Result.fail(new SponsorshipNotFoundError(id.value))
    }

    return Result.ok(sponsorship)
  }

  async findByStudentAndSponsor(
    studentId: string,
    sponsorId: string
  ): Promise<Result<Sponsorship, SponsorshipNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('student_id', studentId)
      .eq('sponsor_id', sponsorId)
      .single()

    if (error || !data) {
      return Result.fail(new SponsorshipNotFoundError(`${studentId}-${sponsorId}`))
    }

    const sponsorship = SponsorshipMapper.toDomain(data as unknown as SponsorshipPersistenceData)
    if (!sponsorship) {
      return Result.fail(new SponsorshipNotFoundError(`${studentId}-${sponsorId}`))
    }

    return Result.ok(sponsorship)
  }

  async findByStudentId(
    studentId: string,
    options?: {
      filters?: SponsorshipFilterOptions
      sort?: SponsorshipSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSponsorships> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('student_id', studentId)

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
      console.error('findByStudentId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const sponsorships = (data ?? [])
      .map((row) => SponsorshipMapper.toDomain(row as unknown as SponsorshipPersistenceData))
      .filter((s): s is Sponsorship => s !== null)

    return {
      sponsorships,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + sponsorships.length,
    }
  }

  async findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: SponsorshipFilterOptions
      sort?: SponsorshipSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedSponsorships> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('sponsor_id', sponsorId)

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
      console.error('findBySponsorId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const sponsorships = (data ?? [])
      .map((row) => SponsorshipMapper.toDomain(row as unknown as SponsorshipPersistenceData))
      .filter((s): s is Sponsorship => s !== null)

    return {
      sponsorships,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + sponsorships.length,
    }
  }

  async findFlagged(limit: number = 100): Promise<Sponsorship[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('fraud_status', 'flagged')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('findFlagged error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => SponsorshipMapper.toDomain(row as unknown as SponsorshipPersistenceData))
      .filter((s): s is Sponsorship => s !== null)
  }

  async existsBetween(studentId: string, sponsorId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('student_id', studentId)
      .eq('sponsor_id', sponsorId)

    if (error) {
      console.error('existsBetween error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async exists(id: SponsorshipId): Promise<boolean> {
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

  async save(sponsorship: Sponsorship): Promise<Result<void, SponsorshipPersistenceError>> {
    const insertData = SponsorshipMapper.toInsert(sponsorship)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save sponsorship error:', error)
      return Result.fail(new SponsorshipPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(sponsorship)
    return Result.ok(undefined)
  }

  async update(sponsorship: Sponsorship): Promise<Result<void, SponsorshipPersistenceError>> {
    const updateData = SponsorshipMapper.toUpdate(sponsorship)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', sponsorship.id.value)
      .eq('version', sponsorship.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update sponsorship error:', error)
      return Result.fail(new SponsorshipPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new SponsorshipPersistenceError(
          'Sponsorship was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(sponsorship)
    return Result.ok(undefined)
  }

  async delete(id: SponsorshipId): Promise<Result<void, SponsorshipPersistenceError>> {
    // Soft delete by updating status to 'revoked'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({ status: 'revoked', updated_at: new Date().toISOString() })
      .eq('id', id.value)

    if (error) {
      console.error('delete sponsorship error:', error)
      return Result.fail(new SponsorshipPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByStudent(studentId: string, filters?: SponsorshipFilterOptions): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('student_id', studentId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByStudent error:', error)
      return 0
    }

    return count ?? 0
  }

  async countBySponsor(sponsorId: string, filters?: SponsorshipFilterOptions): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('sponsor_id', sponsorId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countBySponsor error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStats(
    userId: string,
    role: 'student' | 'sponsor'
  ): Promise<{
    total: number
    active: number
    pending: number
    revoked: number
    totalCommitmentCents: number
  }> {
    const column = role === 'student' ? 'student_id' : 'sponsor_id'

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status, committed_amount_kobo')
      .eq(column, userId)

    if (error) {
      console.error('getStats error:', error)
      return { total: 0, active: 0, pending: 0, revoked: 0, totalCommitmentCents: 0 }
    }

    interface StatsRow {
      status: string
      committed_amount_kobo: number | null
    }
    const rows: StatsRow[] = data ?? []

    return {
      total: rows.length,
      active: rows.filter((r) => r.status === 'accepted').length,
      pending: rows.filter((r) => r.status === 'pending').length,
      revoked: rows.filter((r) => r.status === 'revoked' || r.status === 'declined').length,
      totalCommitmentCents: rows
        .filter((r) => r.status === 'accepted' && r.committed_amount_kobo)
        .reduce((sum, r) => sum + (r.committed_amount_kobo ?? 0), 0),
    }
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: SponsorshipFilterOptions): any {
    if (filters.studentId) {
      query = query.eq('student_id', filters.studentId)
    }
    if (filters.sponsorId) {
      query = query.eq('sponsor_id', filters.sponsorId)
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.relationship) {
      if (Array.isArray(filters.relationship)) {
        query = query.in('relationship', filters.relationship)
      } else {
        query = query.eq('relationship', filters.relationship)
      }
    }
    if (filters.fraudStatus) {
      if (Array.isArray(filters.fraudStatus)) {
        query = query.in('fraud_status', filters.fraudStatus)
      } else {
        query = query.eq('fraud_status', filters.fraudStatus)
      }
    }
    if (filters.hasCommitment !== undefined) {
      if (filters.hasCommitment) {
        query = query.not('committed_amount_kobo', 'is', null)
      } else {
        query = query.is('committed_amount_kobo', null)
      }
    }
    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }
    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'updatedAt' | 'status' | 'relationship'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      status: 'status',
      relationship: 'relationship',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedSponsorships {
    return { sponsorships: [], total: 0, page, limit, hasMore: false }
  }
}
