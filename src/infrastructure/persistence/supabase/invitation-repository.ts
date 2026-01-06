/**
 * Invitation Repository (Supabase Implementation)
 *
 * Implements ISponsorInvitationRepository using Supabase as the data store.
 */

import { SponsorInvitation } from '@/domain/sponsorship/aggregates/sponsor-invitation'
import { InvitationId } from '@/domain/sponsorship/value-objects/invitation-id'
import { InvitationToken } from '@/domain/sponsorship/value-objects/invitation-token'
import type {
  ISponsorInvitationRepository,
  InvitationFilterOptions,
  InvitationSortOptions,
  PaginatedInvitations,
} from '@/domain/sponsorship/repositories/invitation-repository'
import { Result } from '@/domain/shared/types'
import { InvitationNotFoundError, InvitationPersistenceError } from '@/domain/sponsorship/repositories/invitation-repository'
import { InvitationMapper, type InvitationPersistenceData } from '../mappers/invitation-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'sponsor_invitations'

export class InvitationSupabaseRepository
  extends BaseSupabaseRepository<SponsorInvitation>
  implements ISponsorInvitationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: InvitationId): Promise<Result<SponsorInvitation, InvitationNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error || !data) {
      return Result.fail(new InvitationNotFoundError(id.value))
    }

    const invitation = InvitationMapper.toDomain(data as InvitationPersistenceData)
    if (!invitation) {
      return Result.fail(new InvitationNotFoundError(id.value))
    }

    return Result.ok(invitation)
  }

  async findByToken(token: InvitationToken): Promise<Result<SponsorInvitation, InvitationNotFoundError>> {
    return this.findByTokenString(token.value)
  }

  async findByTokenString(token: string): Promise<Result<SponsorInvitation, InvitationNotFoundError>> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('token', token)
      .single()

    if (error || !data) {
      return Result.fail(new InvitationNotFoundError(token))
    }

    const invitation = InvitationMapper.toDomain(data as InvitationPersistenceData)
    if (!invitation) {
      return Result.fail(new InvitationNotFoundError(token))
    }

    return Result.ok(invitation)
  }

  async findPendingByStudentAndEmail(
    studentId: string,
    sponsorEmail: string
  ): Promise<SponsorInvitation | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('student_id', studentId)
      .eq('sponsor_email', sponsorEmail.toLowerCase())
      .eq('status', 'pending')
      .single()

    if (error || !data) {
      return null
    }

    return InvitationMapper.toDomain(data as InvitationPersistenceData)
  }

  async findByStudentId(
    studentId: string,
    options?: {
      filters?: InvitationFilterOptions
      sort?: InvitationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedInvitations> {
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

    const invitations = (data ?? [])
      .map((row) => InvitationMapper.toDomain(row as InvitationPersistenceData))
      .filter((i): i is SponsorInvitation => i !== null)

    return {
      invitations,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + invitations.length,
    }
  }

  async findBySponsorEmail(
    email: string,
    options?: {
      filters?: InvitationFilterOptions
      sort?: InvitationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedInvitations> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('sponsor_email', email.toLowerCase())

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
      console.error('findBySponsorEmail error:', error)
      return this.emptyPaginated(page, limit)
    }

    const invitations = (data ?? [])
      .map((row) => InvitationMapper.toDomain(row as InvitationPersistenceData))
      .filter((i): i is SponsorInvitation => i !== null)

    return {
      invitations,
      total: count ?? 0,
      page,
      limit,
      hasMore: (count ?? 0) > offset + invitations.length,
    }
  }

  async findExpiredPending(limit: number = 100): Promise<SponsorInvitation[]> {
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
      .map((row) => InvitationMapper.toDomain(row as InvitationPersistenceData))
      .filter((i): i is SponsorInvitation => i !== null)
  }

  async exists(id: InvitationId): Promise<boolean> {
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

  async hasPendingInvitation(studentId: string, sponsorEmail: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })
      .eq('student_id', studentId)
      .eq('sponsor_email', sponsorEmail.toLowerCase())
      .eq('status', 'pending')

    if (error) {
      console.error('hasPendingInvitation error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(invitation: SponsorInvitation): Promise<Result<void, InvitationPersistenceError>> {
    const insertData = InvitationMapper.toInsert(invitation)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('save invitation error:', error)
      return Result.fail(new InvitationPersistenceError(`Failed to save: ${error.message}`))
    }

    await this.dispatchEvents(invitation)
    return Result.ok(undefined)
  }

  async update(invitation: SponsorInvitation): Promise<Result<void, InvitationPersistenceError>> {
    const updateData = InvitationMapper.toUpdate(invitation)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', invitation.id.value)
      .eq('version', invitation.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update invitation error:', error)
      return Result.fail(new InvitationPersistenceError(`Failed to update: ${error.message}`))
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      return Result.fail(
        new InvitationPersistenceError(
          'Invitation was modified by another operation. Please refresh and try again.'
        )
      )
    }

    await this.dispatchEvents(invitation)
    return Result.ok(undefined)
  }

  async delete(id: InvitationId): Promise<Result<void, InvitationPersistenceError>> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .delete()
      .eq('id', id.value)

    if (error) {
      console.error('delete invitation error:', error)
      return Result.fail(new InvitationPersistenceError(`Failed to delete: ${error.message}`))
    }

    return Result.ok(undefined)
  }

  async countByStudent(studentId: string, filters?: InvitationFilterOptions): Promise<number> {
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

  async getStatsByStudent(studentId: string): Promise<{
    total: number
    pending: number
    accepted: number
    declined: number
    expired: number
  }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client.from(TABLE_NAME) as any)
      .select('status')
      .eq('student_id', studentId)

    if (error) {
      console.error('getStatsByStudent error:', error)
      return { total: 0, pending: 0, accepted: 0, declined: 0, expired: 0 }
    }

    interface StatsRow {
      status: string
    }
    const rows: StatsRow[] = data ?? []

    return {
      total: rows.length,
      pending: rows.filter((r) => r.status === 'pending').length,
      accepted: rows.filter((r) => r.status === 'accepted').length,
      declined: rows.filter((r) => r.status === 'declined').length,
      expired: rows.filter((r) => r.status === 'expired').length,
    }
  }

  // Private helpers
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: InvitationFilterOptions): any {
    if (filters.studentId) {
      query = query.eq('student_id', filters.studentId)
    }
    if (filters.sponsorEmail) {
      query = query.eq('sponsor_email', filters.sponsorEmail.toLowerCase())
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
    if (filters.isExpired !== undefined) {
      const now = new Date().toISOString()
      if (filters.isExpired) {
        query = query.lt('expires_at', now)
      } else {
        query = query.gte('expires_at', now)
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

  private mapSortField(field: 'createdAt' | 'expiresAt' | 'status'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      expiresAt: 'expires_at',
      status: 'status',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyPaginated(page: number, limit: number): PaginatedInvitations {
    return { invitations: [], total: 0, page, limit, hasMore: false }
  }
}
