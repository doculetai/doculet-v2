/**
 * Supabase Audit Log Repository
 *
 * Implementation of IAuditLogRepository using Supabase.
 * CRITICAL: This is an append-only repository - no updates or deletes.
 */

import { Result } from '@/domain/shared/types'
import { AuditLog } from '@/domain/audit/aggregates/audit-log'
import { AuditLogId } from '@/domain/audit/value-objects/audit-log-id'
import type { AuditActionType } from '@/domain/audit/value-objects/audit-action'
import type { ResourceTypeValue } from '@/domain/audit/value-objects/resource-type'
import {
  type IAuditLogRepository,
  type AuditLogFilterOptions,
  type AuditLogSortOptions,
  type PaginatedAuditLogs,
  type AuditLogStats,
  AuditLogPersistenceError,
} from '@/domain/audit/repositories/audit-log-repository'
import { SimpleSupabaseRepository, type IEventDispatcher, NoOpEventDispatcher } from './base-repository'
import { AuditLogMapper, type AuditLogPersistenceData } from '../mappers/audit-log-mapper'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const TABLE_NAME = 'audit_logs'

export class SupabaseAuditLogRepository
  extends SimpleSupabaseRepository
  implements IAuditLogRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher: IEventDispatcher = new NoOpEventDispatcher()
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: AuditLogId): Promise<AuditLog | null> {
    try {
      const { data, error } = await this.client
        .from(TABLE_NAME)
        .select('*')
        .eq('id', id.value)
        .single<AuditLogPersistenceData>()

      if (error) {
        if (error.code === 'PGRST116') {
          return null // Not found
        }
        throw error
      }

      return data ? AuditLogMapper.toDomain(data) : null
    } catch (error) {
      this.handleError(error, 'findById')
    }
  }

  async findByActorId(
    actorId: string,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    const filters = { ...options?.filters, actorId }
    return this.search(filters, options)
  }

  async findByResource(
    resourceType: ResourceTypeValue,
    resourceId: string,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    const filters = { ...options?.filters, resourceType, resourceId }
    return this.search(filters, options)
  }

  async findByCorrelationId(correlationId: string): Promise<AuditLog[]> {
    try {
      const { data, error } = await this.client
        .from(TABLE_NAME)
        .select('*')
        .or(`request_id.eq.${correlationId},correlation_id.eq.${correlationId}`)
        .order('created_at', { ascending: true })

      if (error) throw error

      return (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)
    } catch (error) {
      this.handleError(error, 'findByCorrelationId')
    }
  }

  async findBySourceEventId(sourceEventId: string): Promise<AuditLog[]> {
    try {
      const { data, error } = await this.client
        .from(TABLE_NAME)
        .select('*')
        .eq('source_event_id', sourceEventId)
        .order('created_at', { ascending: true })

      if (error) throw error

      return (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)
    } catch (error) {
      this.handleError(error, 'findBySourceEventId')
    }
  }

  async findByAction(
    action: AuditActionType,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    const filters = { ...options?.filters, action }
    return this.search(filters, options)
  }

  async findCritical(
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    const filters = { ...options?.filters, severity: 'critical' as const }
    return this.search(filters, options)
  }

  async findImpersonated(
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    const filters = { ...options?.filters, isImpersonated: true }
    return this.search(filters, options)
  }

  async search(
    filters: AuditLogFilterOptions,
    options?: {
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs> {
    try {
      const page = options?.page ?? 1
      const limit = Math.min(options?.limit ?? 20, 100)
      const offset = (page - 1) * limit

      // Build base query
      let query = this.client.from(TABLE_NAME).select('*', { count: 'exact' })

      // Apply filters
      query = this.applyFilters(query, filters)

      // Apply sorting
      const sortField = this.mapSortField(options?.sort?.field ?? 'occurredAt')
      const ascending = options?.sort?.direction === 'asc'
      query = query.order(sortField, { ascending })

      // Apply pagination
      query = query.range(offset, offset + limit - 1)

      const { data, error, count } = await query

      if (error) throw error

      const auditLogs = (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)

      const total = count ?? 0

      return {
        auditLogs,
        total,
        page,
        limit,
        hasMore: offset + auditLogs.length < total,
      }
    } catch (error) {
      this.handleError(error, 'search')
    }
  }

  async exists(id: AuditLogId): Promise<boolean> {
    try {
      const { count, error } = await this.client
        .from(TABLE_NAME)
        .select('id', { count: 'exact', head: true })
        .eq('id', id.value)

      if (error) throw error

      return (count ?? 0) > 0
    } catch (error) {
      this.handleError(error, 'exists')
    }
  }

  async save(auditLog: AuditLog): Promise<Result<void, AuditLogPersistenceError>> {
    try {
      const insertData = AuditLogMapper.toInsert(auditLog)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await this.client.from(TABLE_NAME).insert(insertData as any)

      if (error) {
        return Result.fail(new AuditLogPersistenceError(`Failed to save audit log: ${error.message}`))
      }

      // Dispatch domain events
      const events = auditLog.domainEvents
      if (events.length > 0) {
        await this.eventDispatcher.dispatch([...events])
        auditLog.clearDomainEvents()
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new AuditLogPersistenceError(
          `Failed to save audit log: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async saveBatch(auditLogs: AuditLog[]): Promise<Result<void, AuditLogPersistenceError>> {
    if (auditLogs.length === 0) {
      return Result.ok(undefined)
    }

    try {
      const insertData = AuditLogMapper.toBatchInsert(auditLogs)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await this.client.from(TABLE_NAME).insert(insertData as any)

      if (error) {
        return Result.fail(new AuditLogPersistenceError(`Failed to save audit logs: ${error.message}`))
      }

      // Dispatch domain events from all logs
      for (const auditLog of auditLogs) {
        const events = auditLog.domainEvents
        if (events.length > 0) {
          await this.eventDispatcher.dispatch([...events])
          auditLog.clearDomainEvents()
        }
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new AuditLogPersistenceError(
          `Failed to save audit logs: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async count(filters?: AuditLogFilterOptions): Promise<number> {
    try {
      let query = this.client.from(TABLE_NAME).select('id', { count: 'exact', head: true })

      if (filters) {
        query = this.applyFilters(query, filters)
      }

      const { count, error } = await query

      if (error) throw error

      return count ?? 0
    } catch (error) {
      this.handleError(error, 'count')
    }
  }

  async getStats(filters?: AuditLogFilterOptions): Promise<AuditLogStats> {
    try {
      // Get total count
      const total = await this.count(filters)

      // Get counts by action, severity, resource type
      let query = this.client.from(TABLE_NAME).select('action, severity, resource_type')

      if (filters) {
        query = this.applyFilters(query, filters)
      }

      const { data, error } = await query

      if (error) throw error

      const byAction: Record<string, number> = {}
      const bySeverity: Record<string, number> = { info: 0, warning: 0, critical: 0 }
      const byResourceType: Record<string, number> = {}
      let criticalCount = 0
      const impersonatedCount = 0 // Note: impersonated_by column not available in schema

      for (const row of data as { action: string; severity: string; resource_type: string }[]) {
        // By action
        byAction[row.action] = (byAction[row.action] ?? 0) + 1

        // By severity
        bySeverity[row.severity] = (bySeverity[row.severity] ?? 0) + 1

        // By resource type
        byResourceType[row.resource_type] = (byResourceType[row.resource_type] ?? 0) + 1

        // Critical count
        if (row.severity === 'critical') {
          criticalCount++
        }
      }

      return {
        total,
        byAction,
        bySeverity: bySeverity as Record<'info' | 'warning' | 'critical', number>,
        byResourceType,
        criticalCount,
        impersonatedCount,
      }
    } catch (error) {
      this.handleError(error, 'getStats')
    }
  }

  async getStatsForDateRange(fromDate: Date, toDate: Date): Promise<AuditLogStats> {
    return this.getStats({ fromDate, toDate })
  }

  async findExpired(limit: number = 100): Promise<AuditLog[]> {
    try {
      const { data, error } = await this.client
        .from(TABLE_NAME)
        .select('*')
        .not('expires_at', 'is', null)
        .lt('expires_at', new Date().toISOString())
        .limit(limit)
        .order('expires_at', { ascending: true })

      if (error) throw error

      return (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)
    } catch (error) {
      this.handleError(error, 'findExpired')
    }
  }

  async getActivityTimeline(
    actorId: string,
    options?: {
      fromDate?: Date
      toDate?: Date
      limit?: number
    }
  ): Promise<AuditLog[]> {
    try {
      let query = this.client
        .from(TABLE_NAME)
        .select('*')
        .eq('actor_id', actorId)
        .order('created_at', { ascending: false })
        .limit(options?.limit ?? 50)

      if (options?.fromDate) {
        query = query.gte('created_at', options.fromDate.toISOString())
      }

      if (options?.toDate) {
        query = query.lte('created_at', options.toDate.toISOString())
      }

      const { data, error } = await query

      if (error) throw error

      return (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)
    } catch (error) {
      this.handleError(error, 'getActivityTimeline')
    }
  }

  async getResourceHistory(
    resourceType: ResourceTypeValue,
    resourceId: string,
    options?: {
      fromDate?: Date
      toDate?: Date
      limit?: number
    }
  ): Promise<AuditLog[]> {
    try {
      let query = this.client
        .from(TABLE_NAME)
        .select('*')
        .eq('resource_type', resourceType)
        .eq('resource_id', resourceId)
        .order('created_at', { ascending: false })
        .limit(options?.limit ?? 50)

      if (options?.fromDate) {
        query = query.gte('created_at', options.fromDate.toISOString())
      }

      if (options?.toDate) {
        query = query.lte('created_at', options.toDate.toISOString())
      }

      const { data, error } = await query

      if (error) throw error

      return (data as AuditLogPersistenceData[])
        .map(row => AuditLogMapper.toDomain(row))
        .filter((log): log is AuditLog => log !== null)
    } catch (error) {
      this.handleError(error, 'getResourceHistory')
    }
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private applyFilters(
    query: ReturnType<typeof this.client.from>,
    filters: AuditLogFilterOptions
  ) {
    // Action filter
    if (filters.action) {
      if (Array.isArray(filters.action)) {
        query = query.in('action', filters.action)
      } else {
        query = query.eq('action', filters.action)
      }
    }

    // Severity filter
    if (filters.severity) {
      if (Array.isArray(filters.severity)) {
        query = query.in('severity', filters.severity)
      } else {
        query = query.eq('severity', filters.severity)
      }
    }

    // Resource type filter
    if (filters.resourceType) {
      if (Array.isArray(filters.resourceType)) {
        query = query.in('resource_type', filters.resourceType)
      } else {
        query = query.eq('resource_type', filters.resourceType)
      }
    }

    // Resource ID filter
    if (filters.resourceId) {
      query = query.eq('resource_id', filters.resourceId)
    }

    // Actor ID filter
    if (filters.actorId) {
      query = query.eq('actor_id', filters.actorId)
    }

    // Impersonated filter
    if (filters.isImpersonated !== undefined) {
      if (filters.isImpersonated) {
        query = query.not('impersonated_by', 'is', null)
      } else {
        query = query.is('impersonated_by', null)
      }
    }

    // Correlation ID filter
    if (filters.correlationId) {
      query = query.or(`request_id.eq.${filters.correlationId},correlation_id.eq.${filters.correlationId}`)
    }

    // Date range filters
    if (filters.fromDate) {
      query = query.gte('created_at', filters.fromDate.toISOString())
    }

    if (filters.toDate) {
      query = query.lte('created_at', filters.toDate.toISOString())
    }

    // Expired filter
    if (!filters.includeExpired) {
      query = query.or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
    }

    return query
  }

  private mapSortField(field: string): string {
    const fieldMap: Record<string, string> = {
      occurredAt: 'created_at',
      severity: 'severity',
      action: 'action',
      resourceType: 'resource_type',
    }
    return fieldMap[field] ?? 'created_at'
  }
}
