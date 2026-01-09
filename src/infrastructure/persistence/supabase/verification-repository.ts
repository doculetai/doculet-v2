/**
 * Verification Repository (Supabase Implementation)
 *
 * Implements IVerificationRepository using Supabase as the data store.
 * Handles complex queries with filters, pagination, and statistics.
 */

import { Verification } from '@/domain/verification/aggregates/verification'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type {
  IVerificationRepository,
  VerificationFilters,
  VerificationSortOptions,
  VerificationStatistics,
} from '@/domain/verification/repositories'
import type { PaginatedResult, PaginationParams } from '@/domain/shared/types'
import { VerificationMapper, type VerificationPersistenceData } from '../mappers/verification-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'verifications'

/**
 * Document ID type (from Document context)
 */
interface DocumentId {
  value: string
}

/**
 * Supabase implementation of Verification Repository
 */
export class VerificationSupabaseRepository
  extends BaseSupabaseRepository<Verification>
  implements IVerificationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: VerificationId): Promise<Verification | null> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null // Not found
      }
      console.error('findById error:', error)
      return null
    }

    if (!data) {
      return null
    }

    return VerificationMapper.toDomain(data as unknown as VerificationPersistenceData)
  }

  async findByDocumentId(documentId: DocumentId): Promise<Verification[]> {
    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .eq('document_id', documentId.value)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('findByDocumentId error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => VerificationMapper.toDomain(row as unknown as VerificationPersistenceData))
      .filter((v): v is Verification => v !== null)
  }

  async findByUserId(
    userId: { value: string },
    pagination?: PaginationParams
  ): Promise<PaginatedResult<Verification>> {
    const page = pagination?.page ?? 1
    const limit = pagination?.limit ?? 20
    const offset = (page - 1) * limit

    const { data, count, error } = await this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact' })
      .eq('user_id', userId.value)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (error) {
      console.error('findByUserId error:', error)
      return this.emptyPaginatedResult(page, limit)
    }

    const items = (data ?? [])
      .map((row) => VerificationMapper.toDomain(row as unknown as VerificationPersistenceData))
      .filter((v): v is Verification => v !== null)

    const total = count ?? 0
    const totalPages = Math.ceil(total / limit)

    return {
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    }
  }

  async findAll(
    filters?: VerificationFilters,
    pagination?: PaginationParams,
    sort?: VerificationSortOptions
  ): Promise<PaginatedResult<Verification>> {
    const page = pagination?.page ?? 1
    const limit = pagination?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client.from(TABLE_NAME).select('*', { count: 'exact' })

    // Apply filters
    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    // Apply sorting
    if (sort) {
      const column = this.mapSortField(sort.field)
      builder = builder.order(column, { ascending: sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply pagination
    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findAll error:', error)
      return this.emptyPaginatedResult(page, limit)
    }

    const items = (data ?? [])
      .map((row) => VerificationMapper.toDomain(row as unknown as VerificationPersistenceData))
      .filter((v): v is Verification => v !== null)

    const total = count ?? 0
    const totalPages = Math.ceil(total / limit)

    return {
      data: items,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    }
  }

  async findPendingReview(pagination?: PaginationParams): Promise<PaginatedResult<Verification>> {
    return this.findAll(
      { requiresManualReview: true },
      pagination,
      { field: 'createdAt', direction: 'asc' }
    )
  }

  async findExpired(limit: number = 100): Promise<Verification[]> {
    const now = new Date().toISOString()

    const { data, error } = await this.client
      .from(TABLE_NAME)
      .select('*')
      .lt('expires_at', now)
      .neq('status', 'expired')
      .neq('status', 'failed')
      .limit(limit)

    if (error) {
      console.error('findExpired error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => VerificationMapper.toDomain(row as unknown as VerificationPersistenceData))
      .filter((v): v is Verification => v !== null)
  }

  async save(verification: Verification): Promise<void> {
    const exists = await this.exists(verification.id)

    if (exists) {
      await this.update(verification)
    } else {
      await this.insert(verification)
    }

    // Dispatch domain events
    await this.dispatchEvents(verification)
  }

  private async insert(verification: Verification): Promise<void> {
    const insertData = VerificationMapper.toInsert(verification)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any).insert(insertData)

    if (error) {
      console.error('insert verification error:', error)
      throw new Error(`Failed to insert verification: ${error.message}`)
    }
  }

  private async update(verification: Verification): Promise<void> {
    const updateData = VerificationMapper.toUpdate(verification)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error, data: updateResult } = await (this.client.from(TABLE_NAME) as any)
      .update(updateData)
      .eq('id', verification.id.value)
      .eq('version', verification.version - 1) // Optimistic locking - prevent lost updates
      .select()

    if (error) {
      console.error('update verification error:', error)
      throw new Error(`Failed to update verification: ${error.message}`)
    }

    // Check if update affected any rows (optimistic locking failure)
    if (!updateResult || updateResult.length === 0) {
      throw new Error(
        'Verification was modified by another operation. Please refresh and try again.'
      )
    }
  }

  async delete(id: VerificationId): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(TABLE_NAME) as any)
      .delete()
      .eq('id', id.value)

    if (error) {
      console.error('delete verification error:', error)
      throw new Error(`Failed to delete verification: ${error.message}`)
    }
  }

  /**
   * Save a verification step result to the verification_results table
   */
  async saveResult(verificationId: VerificationId, result: import('@/domain/verification/entities/verification-result').VerificationResult): Promise<void> {
    const RESULTS_TABLE = 'verification_results'

    // Map step type to DB enum values
    const stepTypeMap: Record<string, string> = {
      'ai_analysis': 'ai_analysis',
      'bank_statement_fetch': 'bank_statement_fetch',
      'bank_balance_check': 'account_balance_check',
      'bank_transaction_analysis': 'transaction_analysis',
      'bvn_verification': 'bvn_verification',
      'nin_verification': 'nin_verification',
      'identity_matching': 'identity_match',
      'fraud_check': 'manual_review', // Map fraud_check to manual_review for now
    }

    const insertData = {
      id: result.id.value,
      verification_id: verificationId.value,
      step_type: stepTypeMap[result.stepType] || result.stepType,
      success: result.success,
      confidence: result.confidence.value / 100, // Convert from 0-100 to 0-1 for DB
      details: result.rawData || {},
      error_message: result.errorMessage || null,
      started_at: result.executedAt.toISOString(),
      completed_at: new Date().toISOString(),
      duration_ms: result.durationMs,
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client.from(RESULTS_TABLE) as any).insert(insertData)

    if (error) {
      console.error('saveResult error:', error)
      throw new Error(`Failed to save verification result: ${error.message}`)
    }
  }

  async exists(id: VerificationId): Promise<boolean> {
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

  async count(filters?: VerificationFilters): Promise<number> {
    let builder = this.client
      .from(TABLE_NAME)
      .select('*', { count: 'exact', head: true })

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('count error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStatistics(filters?: {
    userId?: { value: string }
    dateFrom?: Date
    dateTo?: Date
  }): Promise<VerificationStatistics> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let baseQuery = this.client.from(TABLE_NAME).select('status, tier, risk_level, ai_confidence') as any

    if (filters?.userId) {
      baseQuery = baseQuery.eq('user_id', filters.userId.value)
    }
    if (filters?.dateFrom) {
      baseQuery = baseQuery.gte('created_at', filters.dateFrom.toISOString())
    }
    if (filters?.dateTo) {
      baseQuery = baseQuery.lte('created_at', filters.dateTo.toISOString())
    }

    const { data, error } = await baseQuery

    if (error) {
      console.error('getStatistics error:', error)
      return this.emptyStatistics()
    }

    // Type the rows for statistics calculation
    interface StatsRow {
      status: string
      tier: string
      risk_level: string
      ai_confidence: number | null
    }
    const rows: StatsRow[] = data ?? []

    // Calculate statistics
    const total = rows.length
    const verified = rows.filter((r) => r.status === 'fully_verified').length
    const rejected = rows.filter((r) => r.status === 'failed').length
    const pending = rows.filter((r) =>
      ['pending', 'processing', 'pre_verified', 'awaiting_bank'].includes(r.status)
    ).length
    const expired = rows.filter((r) => r.status === 'expired').length

    // Calculate average trust score
    const confidences = rows
      .filter((r) => r.ai_confidence !== null)
      .map((r) => r.ai_confidence as number)
    const averageTrustScore =
      confidences.length > 0
        ? confidences.reduce((sum, c) => sum + c, 0) / confidences.length
        : 0

    // Count by tier
    const byTier = {
      ai_only: rows.filter((r) => r.tier === 'ai_only').length,
      bank_confirmed: rows.filter((r) => r.tier === 'bank_confirmed').length,
      full: rows.filter((r) => r.tier === 'full').length,
    }

    // Count by risk level
    const byRiskLevel = {
      low: rows.filter((r) => r.risk_level === 'low').length,
      medium: rows.filter((r) => r.risk_level === 'medium').length,
      high: rows.filter((r) => r.risk_level === 'high').length,
      critical: rows.filter((r) => r.risk_level === 'critical').length,
    }

    return {
      total,
      verified,
      rejected,
      pending,
      expired,
      averageTrustScore: Math.round(averageTrustScore * 100) / 100,
      byTier,
      byRiskLevel,
    }
  }

  // ============ Private Helpers ============

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: VerificationFilters): any {
    if (filters.status) {
      // Map domain status to DB status
      query = query.eq('status', filters.status.value)
    }

    if (filters.tier) {
      query = query.eq('tier', filters.tier)
    }

    if (filters.riskLevel) {
      query = query.eq('risk_level', filters.riskLevel)
    }

    if (filters.userId) {
      query = query.eq('user_id', filters.userId.value)
    }

    if (filters.documentId) {
      query = query.eq('document_id', filters.documentId.value)
    }

    if (filters.dateFrom) {
      query = query.gte('created_at', filters.dateFrom.toISOString())
    }

    if (filters.dateTo) {
      query = query.lte('created_at', filters.dateTo.toISOString())
    }

    if (filters.requiresManualReview) {
      // High or critical risk requires manual review
      query = query.in('risk_level', ['high', 'critical'])
    }

    return query
  }

  private mapSortField(field: 'createdAt' | 'updatedAt' | 'trustScore' | 'riskLevel'): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      updatedAt: 'updated_at',
      trustScore: 'ai_confidence',
      riskLevel: 'risk_level',
    }
    return fieldMap[field] || 'created_at'
  }

  private emptyStatistics(): VerificationStatistics {
    return {
      total: 0,
      verified: 0,
      rejected: 0,
      pending: 0,
      expired: 0,
      averageTrustScore: 0,
      byTier: { ai_only: 0, bank_confirmed: 0, full: 0 },
      byRiskLevel: { low: 0, medium: 0, high: 0, critical: 0 },
    }
  }

  private emptyPaginatedResult(page: number, limit: number): PaginatedResult<Verification> {
    return {
      data: [],
      pagination: {
        page,
        limit,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    }
  }
}
