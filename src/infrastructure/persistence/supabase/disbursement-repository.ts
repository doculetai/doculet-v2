/**
 * Disbursement Repository (Supabase Implementation)
 *
 * Implements IDisbursementRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import {
  DisbursementPersistenceError,
  DisbursementNotFoundError,
} from '@/domain/sponsorship/repositories/disbursement-repository'
import type {
  IDisbursementRepository,
  DisbursementData,
  DisbursementFilterOptions,
  DisbursementSortOptions,
  PaginatedDisbursements,
} from '@/domain/sponsorship/repositories/disbursement-repository'
import { Disbursement } from '@/domain/sponsorship/aggregates/disbursement'
import { DisbursementId } from '@/domain/sponsorship/value-objects/disbursement-id'
import { DisbursementMapper, type DisbursementPersistenceData } from '../mappers/disbursement-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'disbursements'

export class DisbursementSupabaseRepository
  extends BaseSupabaseRepository<Disbursement>
  implements IDisbursementRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: DisbursementId): Promise<Result<Disbursement, DisbursementNotFoundError>> {
    try {
      const { data, error } = await (this.client as any)
        .from(TABLE_NAME)
        .select('*')
        .eq('id', id.value)
        .single()

      if (error || !data) {
        if (error?.code === 'PGRST116' || !data) {
          return Result.fail(new DisbursementNotFoundError(id.value))
        }
        return Result.fail(
          new DisbursementNotFoundError(id.value)
        )
      }

      const disbursement = DisbursementMapper.toDomain(data as unknown as DisbursementPersistenceData)
      if (!disbursement) {
        return Result.fail(new DisbursementNotFoundError(id.value))
      }

      return Result.ok(disbursement)
    } catch (_error) {
      return Result.fail(
        new DisbursementNotFoundError(id.value)
      )
    }
  }

  async findBySponsorId(
    sponsorId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>> {
    try {
      const page = options?.page ?? 1
      const limit = options?.limit ?? 20
      const offset = (page - 1) * limit

      let query = (this.client as any)
        .from(TABLE_NAME)
        .select(
          `
          *,
          profiles!disbursements_recipient_id_fkey(
            id,
            first_name,
            last_name,
            email
          )
        `,
          { count: 'exact' }
        )
        .eq('sponsor_id', sponsorId)
        .eq('recipient_type', 'student')

      // Apply filters
      if (options?.filters) {
        query = this.applyFilters(query, options.filters)
      }

      // Apply sorting
      if (options?.sort) {
        const column = this.mapSortField(options.sort.field)
        query = query.order(column, { ascending: options.sort.direction === 'asc' })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1)

      const { data, count, error } = await query

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to find disbursements: ${error.message}`, error)
        )
      }

      const items: DisbursementData[] = (data ?? []).map((row: any) => this.mapToDisbursementData(row))

      return Result.ok({
        items,
        total: count ?? 0,
        page,
        limit,
        hasMore: (count ?? 0) > offset + items.length,
      })
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error finding disbursements',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  async findByRecipientId(
    recipientId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>> {
    try {
      const page = options?.page ?? 1
      const limit = options?.limit ?? 20
      const offset = (page - 1) * limit

      let query = (this.client as any)
        .from(TABLE_NAME)
        .select('*', { count: 'exact' })
        .eq('recipient_id', recipientId)

      // Apply filters
      if (options?.filters) {
        query = this.applyFilters(query, options.filters)
      }

      // Apply sorting
      if (options?.sort) {
        const column = this.mapSortField(options.sort.field)
        query = query.order(column, { ascending: options.sort.direction === 'asc' })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1)

      const { data, count, error } = await query

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to find disbursements: ${error.message}`, error)
        )
      }

      const items: DisbursementData[] = (data ?? []).map((row: any) => this.mapToDisbursementData(row))

      return Result.ok({
        items,
        total: count ?? 0,
        page,
        limit,
        hasMore: (count ?? 0) > offset + items.length,
      })
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error finding disbursements',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  async findBySponsorshipId(
    sponsorshipId: string,
    options?: {
      filters?: DisbursementFilterOptions
      sort?: DisbursementSortOptions
      page?: number
      limit?: number
    }
  ): Promise<Result<PaginatedDisbursements, DisbursementPersistenceError>> {
    try {
      const page = options?.page ?? 1
      const limit = options?.limit ?? 20
      const offset = (page - 1) * limit

      let query = (this.client as any)
        .from(TABLE_NAME)
        .select('*', { count: 'exact' })
        .eq('sponsorship_id', sponsorshipId)

      // Apply filters
      if (options?.filters) {
        query = this.applyFilters(query, options.filters)
      }

      // Apply sorting
      if (options?.sort) {
        const column = this.mapSortField(options.sort.field)
        query = query.order(column, { ascending: options.sort.direction === 'asc' })
      } else {
        query = query.order('created_at', { ascending: false })
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1)

      const { data, count, error } = await query

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to find disbursements: ${error.message}`, error)
        )
      }

      const items: DisbursementData[] = (data ?? []).map((row: any) => this.mapToDisbursementData(row))

      return Result.ok({
        items,
        total: count ?? 0,
        page,
        limit,
        hasMore: (count ?? 0) > offset + items.length,
      })
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error finding disbursements',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  async countBySponsor(
    sponsorId: string,
    filters?: DisbursementFilterOptions
  ): Promise<Result<number, DisbursementPersistenceError>> {
    try {
      let query = (this.client as any).from(TABLE_NAME).select('*', { count: 'exact', head: true }).eq('sponsor_id', sponsorId)

      if (filters) {
        query = this.applyFilters(query, filters)
      }

      const { count, error } = await query

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to count disbursements: ${error.message}`, error)
        )
      }

      return Result.ok(count ?? 0)
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error counting disbursements',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  async getSponsorStats(sponsorId: string): Promise<
    Result<
      {
        total: number
        pending: number
        approved: number
        processing: number
        completed: number
        failed: number
        totalAmountKobo: number
        completedAmountKobo: number
      },
      DisbursementPersistenceError
    >
  > {
    try {
      const { data, error } = await (this.client as any)
        .from(TABLE_NAME)
        .select('status, amount_kobo')
        .eq('sponsor_id', sponsorId)

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to get stats: ${error.message}`, error)
        )
      }

      const disbursements = (data ?? []) as Array<{ status: string; amount_kobo: number }>

      const stats = {
        total: disbursements.length,
        pending: disbursements.filter((d) => d.status === 'pending').length,
        approved: disbursements.filter((d) => d.status === 'approved').length,
        processing: disbursements.filter((d) => d.status === 'processing').length,
        completed: disbursements.filter((d) => d.status === 'completed').length,
        failed: disbursements.filter((d) => d.status === 'failed').length,
        totalAmountKobo: disbursements.reduce((sum, d) => sum + (d.amount_kobo || 0), 0),
        completedAmountKobo: disbursements
          .filter((d) => d.status === 'completed')
          .reduce((sum, d) => sum + (d.amount_kobo || 0), 0),
      }

      return Result.ok(stats)
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error getting stats',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  /**
   * Apply filters to query
   */
  private applyFilters(query: any, filters: DisbursementFilterOptions): any {
    if (filters.recipientId) {
      query = query.eq('recipient_id', filters.recipientId)
    }

    if (filters.sponsorshipId) {
      query = query.eq('sponsorship_id', filters.sponsorshipId)
    }

    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }

    if (filters.purpose) {
      if (Array.isArray(filters.purpose)) {
        query = query.in('purpose', filters.purpose)
      } else {
        query = query.eq('purpose', filters.purpose)
      }
    }

    if (filters.recipientType) {
      query = query.eq('recipient_type', filters.recipientType)
    }

    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }

    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }

    return query
  }

  /**
   * Map sort field to database column
   */
  private mapSortField(field: DisbursementSortOptions['field']): string {
    const mapping: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      amount: 'amount_kobo',
      status: 'status',
    }
    return mapping[field] ?? 'created_at'
  }

  /**
   * Save a new disbursement aggregate
   */
  async save(disbursement: Disbursement): Promise<Result<void, DisbursementPersistenceError>> {
    try {
      const insertData = DisbursementMapper.toInsert(disbursement)

      const { error } = await (this.client as any)
        .from(TABLE_NAME)
        .insert(insertData)

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to save disbursement: ${error.message}`, error)
        )
      }

      await this.dispatchEvents(disbursement)
      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error saving disbursement',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  /**
   * Update an existing disbursement aggregate
   */
  async update(disbursement: Disbursement): Promise<Result<void, DisbursementPersistenceError>> {
    try {
      const updateData = DisbursementMapper.toUpdate(disbursement)

      const { error } = await (this.client as any)
        .from(TABLE_NAME)
        .update(updateData)
        .eq('id', disbursement.id.value)
        .eq('version', disbursement.version - 1) // Optimistic locking

      if (error) {
        return Result.fail(
          new DisbursementPersistenceError(`Failed to update disbursement: ${error.message}`, error)
        )
      }

      await this.dispatchEvents(disbursement)
      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new DisbursementPersistenceError(
          'Unexpected error updating disbursement',
          error instanceof Error ? error : new Error(String(error))
        )
      )
    }
  }

  /**
   * Map database row to DisbursementData
   */
  private mapToDisbursementData(row: any): DisbursementData {
    return {
      id: row.id,
      sponsorId: row.sponsor_id,
      recipientId: row.recipient_id,
      sponsorshipId: row.sponsorship_id ?? null,
      amountKobo: row.amount_kobo,
      currency: row.currency ?? 'NGN',
      purpose: row.purpose,
      purposeDescription: row.purpose_description ?? null,
      recipientType: row.recipient_type,
      status: row.status,
      requiresApproval: row.requires_approval ?? true,
      approvedAt: row.approved_at ?? null,
      approvedBy: row.approved_by ?? null,
      rejectionReason: row.rejection_reason ?? null,
      paymentMethod: row.payment_method ?? null,
      paymentReference: row.payment_reference ?? null,
      transactionId: row.transaction_id ?? null,
      bankAccountId: row.bank_account_id ?? null,
      bankName: row.bank_name ?? null,
      accountNumberLast4: row.account_number_last4 ?? null,
      scheduledFor: row.scheduled_for ?? null,
      processedAt: row.processed_at ?? null,
      completedAt: row.completed_at ?? null,
      failedAt: row.failed_at ?? null,
      failureReason: row.failure_reason ?? null,
      supportingDocuments: row.supporting_documents ?? null,
      notes: row.notes ?? null,
      version: row.version ?? 1,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      createdBy: row.created_by ?? null,
      updatedBy: row.updated_by ?? null,
    }
  }
}

