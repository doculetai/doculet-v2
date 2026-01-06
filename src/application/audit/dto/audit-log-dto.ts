/**
 * Audit Log DTOs
 *
 * Data Transfer Objects for the Audit bounded context.
 */

import type { AuditActionType, AuditSeverityType, ResourceTypeValue } from '@/domain/audit'

/**
 * Full audit log details
 */
export interface AuditLogDTO {
  id: string
  action: AuditActionType
  actionLabel: string
  actionCategory: string
  severity: AuditSeverityType
  severityLabel: string
  actor: ActorDTO
  resourceType: ResourceTypeValue
  resourceTypeLabel: string
  resourceId: string
  resourceName: string | null
  change: ResourceChangeDTO | null
  sourceEventId: string | null
  correlationId: string | null
  metadata: Record<string, unknown>
  occurredAt: string
  expiresAt: string | null
  isPermanent: boolean
  isExpired: boolean
  isCritical: boolean
  isImpersonated: boolean
  displaySummary: string
}

/**
 * Summary for list views
 */
export interface AuditLogSummaryDTO {
  id: string
  action: AuditActionType
  actionLabel: string
  severity: AuditSeverityType
  severityColor: 'blue' | 'yellow' | 'red'
  actor: ActorSummaryDTO
  resourceType: ResourceTypeValue
  resourceId: string
  resourceName: string | null
  occurredAt: string
  isCritical: boolean
  isImpersonated: boolean
}

/**
 * Full actor details
 */
export interface ActorDTO {
  userId: string
  userRole: string
  ipAddress: string | null
  shortUserAgent: string | null
  sessionId: string | null
  impersonatedBy: string | null
  isImpersonated: boolean
}

/**
 * Actor summary for list views
 */
export interface ActorSummaryDTO {
  userId: string
  userRole: string
  isImpersonated: boolean
  impersonatedBy: string | null
}

/**
 * Resource change details
 */
export interface ResourceChangeDTO {
  oldData: Record<string, unknown> | null
  newData: Record<string, unknown> | null
  changedFields: string[]
  diff: Array<{
    field: string
    oldValue: unknown
    newValue: unknown
  }>
  isCreation: boolean
  isDeletion: boolean
  isUpdate: boolean
}

/**
 * Audit statistics
 */
export interface AuditStatsDTO {
  total: number
  byAction: Record<string, number>
  bySeverity: Record<AuditSeverityType, number>
  byResourceType: Record<string, number>
  criticalCount: number
  impersonatedCount: number
  dateRange?: {
    from: string
    to: string
  }
}

/**
 * Paginated audit logs result
 */
export interface PaginatedAuditLogsDTO {
  auditLogs: AuditLogSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Activity timeline item
 */
export interface ActivityTimelineItemDTO {
  id: string
  action: AuditActionType
  actionLabel: string
  severity: AuditSeverityType
  resourceType: ResourceTypeValue
  resourceId: string
  resourceName: string | null
  occurredAt: string
  displaySummary: string
}

/**
 * Activity timeline for a user
 */
export interface ActivityTimelineDTO {
  userId: string
  items: ActivityTimelineItemDTO[]
  fromDate: string | null
  toDate: string | null
}

/**
 * Resource history item
 */
export interface ResourceHistoryItemDTO {
  id: string
  action: AuditActionType
  actionLabel: string
  actor: ActorSummaryDTO
  change: ResourceChangeDTO | null
  occurredAt: string
}

/**
 * Resource history
 */
export interface ResourceHistoryDTO {
  resourceType: ResourceTypeValue
  resourceId: string
  items: ResourceHistoryItemDTO[]
  fromDate: string | null
  toDate: string | null
}
