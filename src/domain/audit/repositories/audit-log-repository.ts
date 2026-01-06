/**
 * Audit Log Repository Interface
 *
 * Defines the contract for AuditLog persistence operations.
 * CRITICAL: This is a write-heavy, append-only repository.
 * NO update or delete operations are allowed.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { AuditLog } from '../aggregates/audit-log'
import { AuditLogId } from '../value-objects/audit-log-id'
import type { AuditActionType } from '../value-objects/audit-action'
import type { AuditSeverityType } from '../value-objects/audit-severity'
import type { ResourceTypeValue } from '../value-objects/resource-type'

export interface AuditLogFilterOptions {
  action?: AuditActionType | AuditActionType[]
  severity?: AuditSeverityType | AuditSeverityType[]
  resourceType?: ResourceTypeValue | ResourceTypeValue[]
  resourceId?: string
  actorId?: string
  isImpersonated?: boolean
  correlationId?: string
  fromDate?: Date
  toDate?: Date
  includeExpired?: boolean
}

export interface AuditLogSortOptions {
  field: 'occurredAt' | 'severity' | 'action' | 'resourceType'
  direction: 'asc' | 'desc'
}

export interface PaginatedAuditLogs {
  auditLogs: AuditLog[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface AuditLogStats {
  total: number
  byAction: Record<string, number>
  bySeverity: Record<AuditSeverityType, number>
  byResourceType: Record<string, number>
  criticalCount: number
  impersonatedCount: number
}

export class AuditLogNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('AuditLog', id)
  }
}

export class AuditLogPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface IAuditLogRepository {
  /**
   * Find an audit log by ID
   * Returns null if not found (consistent with other repositories)
   */
  findById(id: AuditLogId): Promise<AuditLog | null>

  /**
   * Find audit logs by user ID (as actor)
   */
  findByActorId(
    actorId: string,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Find audit logs for a specific resource
   */
  findByResource(
    resourceType: ResourceTypeValue,
    resourceId: string,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Find audit logs by correlation ID (for request tracing)
   */
  findByCorrelationId(correlationId: string): Promise<AuditLog[]>

  /**
   * Find audit logs by source event ID
   */
  findBySourceEventId(sourceEventId: string): Promise<AuditLog[]>

  /**
   * Find audit logs by action type
   */
  findByAction(
    action: AuditActionType,
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Find critical audit logs
   */
  findCritical(
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Find audit logs involving impersonation
   */
  findImpersonated(
    options?: {
      filters?: AuditLogFilterOptions
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Search audit logs with complex filters
   */
  search(
    filters: AuditLogFilterOptions,
    options?: {
      sort?: AuditLogSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedAuditLogs>

  /**
   * Check if an audit log exists
   */
  exists(id: AuditLogId): Promise<boolean>

  /**
   * Save a new audit log
   * This is the ONLY write operation allowed
   */
  save(auditLog: AuditLog): Promise<Result<void, AuditLogPersistenceError>>

  /**
   * Bulk save audit logs (for batch processing)
   */
  saveBatch(auditLogs: AuditLog[]): Promise<Result<void, AuditLogPersistenceError>>

  // NO update() method - Audit logs are immutable
  // NO delete() method - Audit logs cannot be deleted

  /**
   * Count audit logs matching filters
   */
  count(filters?: AuditLogFilterOptions): Promise<number>

  /**
   * Get audit log statistics
   */
  getStats(filters?: AuditLogFilterOptions): Promise<AuditLogStats>

  /**
   * Get statistics for a specific date range
   */
  getStatsForDateRange(fromDate: Date, toDate: Date): Promise<AuditLogStats>

  /**
   * Find expired audit logs for archival/cleanup
   * Note: Even expired logs may be archived, not deleted
   */
  findExpired(limit?: number): Promise<AuditLog[]>

  /**
   * Get activity timeline for a user
   */
  getActivityTimeline(
    actorId: string,
    options?: {
      fromDate?: Date
      toDate?: Date
      limit?: number
    }
  ): Promise<AuditLog[]>

  /**
   * Get change history for a resource
   */
  getResourceHistory(
    resourceType: ResourceTypeValue,
    resourceId: string,
    options?: {
      fromDate?: Date
      toDate?: Date
      limit?: number
    }
  ): Promise<AuditLog[]>
}
