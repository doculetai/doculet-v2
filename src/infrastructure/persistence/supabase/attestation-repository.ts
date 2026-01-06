/**
 * Attestation Repository (Supabase Implementation)
 *
 * Implements IAttestationRepository using Supabase as the data store.
 */

import { Attestation } from '@/domain/sponsorship/aggregates/attestation'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type {
  IAttestationRepository,
  AttestationFilterOptions,
  AttestationSortOptions,
  PaginatedAttestations,
} from '@/domain/sponsorship/repositories/attestation-repository'
import { Result } from '@/domain/shared/types'
import { AttestationNotFoundError, AttestationPersistenceError } from '@/domain/sponsorship/repositories/attestation-repository'
import { AttestationMapper, type AttestationRow } from '../mappers/attestation-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'attestations'

export class AttestationSupabaseRepository
  extends BaseSupabaseRepository<Attestation>
  implements IAttestationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: AttestationId): Promise<Result<Attestation, AttestationNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new AttestationNotFoundError(id.value))
    }

    const attestation = AttestationMapper.toDomain(data as AttestationRow)
    if (!attestation) {
      return Result.fail(new AttestationNotFoundError(id.value))
    }

    return Result.ok(attestation)
  }

  async findBySponsorshipAndDocument(
    sponsorshipId: SponsorshipId,
    documentId: string
  ): Promise<Result<Attestation, AttestationNotFoundError>> {
    // Use target_id instead of document_id (DB schema uses target_id for document reference)
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('sponsorship_id', sponsorshipId.value)
      .eq('target_id', documentId)
      .single()

    if (error || !data) {
      return Result.fail(new AttestationNotFoundError(`${sponsorshipId.value}-${documentId}`))
    }

    const attestation = AttestationMapper.toDomain(data as AttestationRow)
    if (!attestation) {
      return Result.fail(new AttestationNotFoundError(`${sponsorshipId.value}-${documentId}`))
    }

    return Result.ok(attestation)
  }

  async findByDocumentId(
    documentId: string,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    // Use target_id instead of document_id (DB schema uses target_id for document reference)
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('target_id', documentId)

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
      console.error('findByDocumentId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const attestations = (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)

    return {
      attestations,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + attestations.length,
    }
  }

  async findBySponsorshipId(
    sponsorshipId: SponsorshipId,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('sponsorship_id', sponsorshipId.value)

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
      console.error('findBySponsorshipId error:', error)
      return this.emptyPaginated(page, limit)
    }

    const attestations = (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)

    return {
      attestations,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + attestations.length,
    }
  }

  async findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: AttestationFilterOptions
      sort?: AttestationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAttestations> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('sponsor_id', sponsorId)

    // Apply additional filters (excluding sponsorId since we're already filtering by it)
    if (options?.filters) {
      const filtersWithoutSponsorId = { ...options.filters }
      delete filtersWithoutSponsorId.sponsorId
      builder = this.applyFilters(builder, filtersWithoutSponsorId)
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

    const attestations = (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)

    return {
      attestations,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + attestations.length,
    }
  }

  async findPendingBySponsor(sponsorId: string): Promise<Attestation[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('sponsor_id', sponsorId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('findPendingBySponsor error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)
  }

  async findNeedingReview(limit: number = 100): Promise<Attestation[]> {
    // DB doesn't have fraud_status column, filter by status = 'flagged' instead
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'flagged')
      .order('signed_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findNeedingReview error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)
  }

  async findFlagged(limit: number = 100): Promise<Attestation[]> {
    // DB doesn't have fraud_status column, filter by status = 'flagged' instead
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'flagged')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('findFlagged error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)
  }

  async findExpiredPending(limit: number = 100): Promise<Attestation[]> {
    const now = new Date().toISOString()

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('status', 'pending')
      .lt('expires_at', now)
      .order('expires_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findExpiredPending error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => AttestationMapper.toDomain(row as AttestationRow))
      .filter((a): a is Attestation => a !== null)
  }

  async exists(id: AttestationId): Promise<boolean> {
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

  async existsForSponsorshipAndDocument(
    sponsorshipId: SponsorshipId,
    documentId: string
  ): Promise<boolean> {
    // Use target_id instead of document_id (DB schema uses target_id for document reference)
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('sponsorship_id', sponsorshipId.value)
      .eq('target_id', documentId)

    if (error) {
      console.error('existsForSponsorshipAndDocument error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(attestation: Attestation): Promise<Result<void, AttestationPersistenceError>> {
    const insertData = AttestationMapper.toInsert(attestation)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save attestation error:', error)
      return Result.fail(new AttestationPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(attestation)
    return Result.ok(undefined)
  }

  async update(attestation: Attestation): Promise<Result<void, AttestationPersistenceError>> {
    const updateData = AttestationMapper.toUpdate(attestation)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', attestation.id.value)
      .eq('version', attestation.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update attestation error:', error)
      return Result.fail(new AttestationPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new AttestationPersistenceError(
          'Attestation was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(attestation)
    return Result.ok(undefined)
  }

  async delete(id: AttestationId): Promise<Result<void, AttestationPersistenceError>> {
    // Soft delete by updating status to 'revoked'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .update({ status: 'revoked', updated_at: new Date().toISOString() })
      .eq('id', id.value)

    if (error) {
      console.error('delete attestation error:', error)
      return Result.fail(new AttestationPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countBySponsor(sponsorId: string, filters?: AttestationFilterOptions): Promise<number> {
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

  async countByStudent(studentId: string, filters?: AttestationFilterOptions): Promise<number> {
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

  async getStats(userId: string, role: 'student' | 'sponsor'): Promise<{
    total: number
    pending: number
    signed: number
    approved: number
    flagged: number
    rejected: number
  }> {
    const column = role === 'student' ? 'student_id' : 'sponsor_id'

    // DB doesn't have fraud_status column, just select status
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')
      .eq(column, userId)

    if (error) {
      console.error('getStats error:', error)
      return { total: 0, pending: 0, signed: 0, approved: 0, flagged: 0, rejected: 0 }
    }

    interface StatsRow {
      status: string
    }
    const rows: StatsRow[] = data ?? []

    return {
      total: rows.length,
      pending: rows.filter((r) => r.status === 'pending').length,
      signed: rows.filter((r) => r.status === 'signed').length,
      approved: rows.filter((r) => r.status === 'approved').length,
      flagged: rows.filter((r) => r.status === 'flagged').length, // Use status instead of fraud_status
      rejected: rows.filter((r) => r.status === 'rejected').length,
    }
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: AttestationFilterOptions): any {
    if (filters.sponsorshipId) {
      query = query.eq('sponsorship_id', filters.sponsorshipId)
    }
    if (filters.documentId) {
      // Use target_id instead of document_id (DB schema uses target_id for document reference)
      query = query.eq('target_id', filters.documentId)
    }
    if (filters.sponsorId) {
      query = query.eq('sponsor_id', filters.sponsorId)
    }
    if (filters.studentId) {
      query = query.eq('student_id', filters.studentId)
    }
    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }
    if (filters.fraudStatus) {
      // DB doesn't have fraud_status column, map to status = 'flagged'
      // This is a workaround - fraudStatus filter will check if status is flagged
      if (Array.isArray(filters.fraudStatus)) {
        if (filters.fraudStatus.includes('flagged')) {
          query = query.eq('status', 'flagged')
        }
      } else if (filters.fraudStatus === 'flagged') {
        query = query.eq('status', 'flagged')
      }
    }
    if (filters.isSigned !== undefined) {
      if (filters.isSigned) {
        query = query.not('signed_at', 'is', null)
      } else {
        query = query.is('signed_at', null)
      }
    }
    if (filters.needsReview) {
      // DB doesn't have fraud_status column, just filter by status = 'flagged'
      query = query.eq('status', 'flagged')
    }
    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }
    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }
    return query
  }

  private mapSortField(field: 'createdAt' | 'signedAt' | 'status' | 'expiresAt'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      signedAt: 'signed_at',
      status: 'status',
      expiresAt: 'expires_at',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedAttestations {
    return { attestations: [], total: 0, page, limit, hasMore: false }
  }
}
