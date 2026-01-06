/**
 * Audit Log Mappers
 *
 * Maps domain entities to DTOs for the Audit bounded context.
 */

import type { AuditLog } from '@/domain/audit/aggregates/audit-log'
import type { ActorInfo } from '@/domain/audit/value-objects/actor-info'
import type { ResourceChange } from '@/domain/audit/value-objects/resource-change'
import type {
  AuditLogDTO,
  AuditLogSummaryDTO,
  ActorDTO,
  ActorSummaryDTO,
  ResourceChangeDTO,
  ActivityTimelineItemDTO,
  ResourceHistoryItemDTO,
} from '../dto/audit-log-dto'

/**
 * Map AuditLog aggregate to full AuditLogDTO
 */
export function mapAuditLogToDTO(log: AuditLog): AuditLogDTO {
  return {
    id: log.id.value,
    action: log.action.value,
    actionLabel: log.action.label,
    actionCategory: log.action.category,
    severity: log.severity.value,
    severityLabel: log.severity.label,
    actor: mapActorToDTO(log.actor),
    resourceType: log.resourceType.value,
    resourceTypeLabel: log.resourceType.label,
    resourceId: log.resourceId,
    resourceName: log.resourceName,
    change: log.change ? mapResourceChangeToDTO(log.change) : null,
    sourceEventId: log.sourceEventId,
    correlationId: log.correlationId,
    metadata: log.metadata,
    occurredAt: log.occurredAt.toISOString(),
    expiresAt: log.expiresAt?.toISOString() ?? null,
    isPermanent: log.isPermanent,
    isExpired: log.isExpired,
    isCritical: log.isCritical,
    isImpersonated: log.isImpersonated,
    displaySummary: log.getDisplaySummary(),
  }
}

/**
 * Map AuditLog to summary DTO for list views
 */
export function mapAuditLogToSummary(log: AuditLog): AuditLogSummaryDTO {
  return {
    id: log.id.value,
    action: log.action.value,
    actionLabel: log.action.label,
    severity: log.severity.value,
    severityColor: getSeverityColor(log.severity.value),
    actor: mapActorToSummary(log.actor),
    resourceType: log.resourceType.value,
    resourceId: log.resourceId,
    resourceName: log.resourceName,
    occurredAt: log.occurredAt.toISOString(),
    isCritical: log.isCritical,
    isImpersonated: log.isImpersonated,
  }
}

/**
 * Map ActorInfo to ActorDTO
 */
export function mapActorToDTO(actor: ActorInfo): ActorDTO {
  return {
    userId: actor.userId,
    userRole: actor.userRole,
    ipAddress: actor.maskedIpAddress,
    shortUserAgent: actor.shortUserAgent,
    sessionId: actor.sessionId,
    impersonatedBy: actor.impersonatedBy,
    isImpersonated: actor.isImpersonated,
  }
}

/**
 * Map ActorInfo to ActorSummaryDTO
 */
export function mapActorToSummary(actor: ActorInfo): ActorSummaryDTO {
  return {
    userId: actor.userId,
    userRole: actor.userRole,
    isImpersonated: actor.isImpersonated,
    impersonatedBy: actor.impersonatedBy,
  }
}

/**
 * Map ResourceChange to ResourceChangeDTO
 */
export function mapResourceChangeToDTO(
  change: ResourceChange
): ResourceChangeDTO {
  return {
    oldData: change.getRedactedOldData(),
    newData: change.getRedactedNewData(),
    changedFields: change.changedFields,
    diff: change.getDiff(),
    isCreation: change.isCreation,
    isDeletion: change.isDeletion,
    isUpdate: change.isUpdate,
  }
}

/**
 * Map AuditLog to ActivityTimelineItemDTO
 */
export function mapAuditLogToTimelineItem(log: AuditLog): ActivityTimelineItemDTO {
  return {
    id: log.id.value,
    action: log.action.value,
    actionLabel: log.action.label,
    severity: log.severity.value,
    resourceType: log.resourceType.value,
    resourceId: log.resourceId,
    resourceName: log.resourceName,
    occurredAt: log.occurredAt.toISOString(),
    displaySummary: log.getDisplaySummary(),
  }
}

/**
 * Map AuditLog to ResourceHistoryItemDTO
 */
export function mapAuditLogToHistoryItem(log: AuditLog): ResourceHistoryItemDTO {
  return {
    id: log.id.value,
    action: log.action.value,
    actionLabel: log.action.label,
    actor: mapActorToSummary(log.actor),
    change: log.change ? mapResourceChangeToDTO(log.change) : null,
    occurredAt: log.occurredAt.toISOString(),
  }
}

/**
 * Batch mapping helpers
 */
export function mapAuditLogsToSummaries(logs: AuditLog[]): AuditLogSummaryDTO[] {
  return logs.map(mapAuditLogToSummary)
}

export function mapAuditLogsToTimelineItems(logs: AuditLog[]): ActivityTimelineItemDTO[] {
  return logs.map(mapAuditLogToTimelineItem)
}

export function mapAuditLogsToHistoryItems(logs: AuditLog[]): ResourceHistoryItemDTO[] {
  return logs.map(mapAuditLogToHistoryItem)
}

/**
 * Get severity color for UI
 */
function getSeverityColor(severity: string): 'blue' | 'yellow' | 'red' {
  switch (severity) {
    case 'critical':
      return 'red'
    case 'warning':
      return 'yellow'
    default:
      return 'blue'
  }
}
