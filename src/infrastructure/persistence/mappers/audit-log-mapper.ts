/**
 * Audit Log Mapper
 *
 * Maps between AuditLog aggregate and Supabase audit_logs table.
 * Audit logs are immutable - only insert mapping is needed.
 */

import { AuditLog } from '@/domain/audit/aggregates/audit-log'
import { AuditLogId } from '@/domain/audit/value-objects/audit-log-id'
import { AuditAction } from '@/domain/audit/value-objects/audit-action'
import { AuditSeverity } from '@/domain/audit/value-objects/audit-severity'
import { ResourceType } from '@/domain/audit/value-objects/resource-type'
import { ActorInfo } from '@/domain/audit/value-objects/actor-info'
import { ResourceChange } from '@/domain/audit/value-objects/resource-change'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Persistence Data Interface
// ============================================================================

/**
 * Database row structure for audit_logs table
 */
export interface AuditLogPersistenceData {
  id: string

  // Actor
  actor_id: string | null
  actor_type: string
  actor_email: string | null
  actor_ip: string | null
  actor_user_agent: string | null

  // Action
  action: string

  // Target resource
  resource_type: string
  resource_id: string | null
  resource_name: string | null

  // Change details
  previous_state: Record<string, unknown> | null
  new_state: Record<string, unknown> | null
  changed_fields: string[] | null

  // Context
  description: string | null
  reason: string | null
  metadata: Record<string, unknown>

  // Request context
  request_id: string | null
  session_id: string | null

  // Severity
  severity: string

  // Timestamp
  created_at: string
}

/**
 * Extended persistence data with computed fields
 */
export interface AuditLogFullPersistenceData extends AuditLogPersistenceData {
  // Additional fields for reconstitution
  expires_at: string | null
  source_event_id: string | null
  correlation_id: string | null
  impersonated_by: string | null
}

// ============================================================================
// Audit Log Mapper
// ============================================================================

export class AuditLogMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: AuditLogPersistenceData): AuditLog | null {
    try {
      const id = AuditLogId.fromString(row.id)

      // Parse action
      const actionResult = AuditAction.create(row.action)
      if (!Result.isOk(actionResult)) {
        console.error('Failed to parse action:', actionResult.error.message)
        return null
      }

      // Parse severity
      const severityResult = AuditSeverity.create(row.severity)
      if (!Result.isOk(severityResult)) {
        console.error('Failed to parse severity:', severityResult.error.message)
        return null
      }

      // Parse resource type
      const resourceTypeResult = ResourceType.create(row.resource_type)
      if (!Result.isOk(resourceTypeResult)) {
        console.error('Failed to parse resource type:', resourceTypeResult.error.message)
        return null
      }

      // Create actor info
      const actorInfo = ActorInfo.fromObject({
        userId: row.actor_id ?? 'system',
        userRole: row.actor_type,
        ipAddress: row.actor_ip ?? undefined,
        userAgent: row.actor_user_agent ?? undefined,
        sessionId: row.session_id ?? undefined,
        impersonatedBy: (row as AuditLogFullPersistenceData).impersonated_by ?? undefined,
      })

      // Create resource change
      let resourceChange: ResourceChange
      if (row.previous_state || row.new_state) {
        const changeResult = ResourceChange.create({
          oldData: row.previous_state,
          newData: row.new_state,
          changedFields: row.changed_fields ?? undefined,
          sensitiveFields: resourceTypeResult.value.sensitiveFields,
        })
        if (Result.isOk(changeResult)) {
          resourceChange = changeResult.value
        } else {
          resourceChange = ResourceChange.empty()
        }
      } else {
        resourceChange = ResourceChange.empty()
      }

      // Parse dates
      const occurredAt = new Date(row.created_at)
      const fullRow = row as AuditLogFullPersistenceData
      const expiresAt = fullRow.expires_at ? new Date(fullRow.expires_at) : null

      // Reconstitute aggregate
      const auditLog = AuditLog.reconstitute({
        id,
        action: actionResult.value,
        severity: severityResult.value,
        actor: actorInfo,
        resourceType: resourceTypeResult.value,
        resourceId: row.resource_id ?? '',
        resourceName: row.resource_name,
        change: resourceChange,
        sourceEventId: fullRow.source_event_id ?? null,
        correlationId: fullRow.correlation_id ?? row.request_id,
        metadata: row.metadata ?? {},
        occurredAt,
        expiresAt,
        version: 0, // Audit logs are immutable, version is always 0
      })

      return auditLog
    } catch (error) {
      console.error('Failed to reconstitute AuditLog:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to database row for insert
   * Note: Audit logs are immutable, so no update method is provided
   */
  static toInsert(
    auditLog: AuditLog
  ): Omit<AuditLogPersistenceData, 'created_at'> & {
    expires_at: string | null
    source_event_id: string | null
    correlation_id: string | null
    impersonated_by: string | null
  } {
    return {
      id: auditLog.id.value,

      // Actor
      actor_id: auditLog.actor.userId !== 'system' ? auditLog.actor.userId : null,
      actor_type: auditLog.actor.userRole,
      actor_email: null, // Email lookup would be done separately if needed
      actor_ip: auditLog.actor.ipAddress,
      actor_user_agent: auditLog.actor.userAgent,

      // Action
      action: auditLog.action.value,

      // Target resource
      resource_type: auditLog.resourceType.value,
      resource_id: auditLog.resourceId || null,
      resource_name: auditLog.resourceName,

      // Change details
      previous_state: auditLog.change.getRedactedOldData(),
      new_state: auditLog.change.getRedactedNewData(),
      changed_fields: auditLog.change.changedFields.length > 0 ? auditLog.change.changedFields : null,

      // Context
      description: auditLog.getDisplaySummary(),
      reason: null,
      metadata: auditLog.metadata,

      // Request context
      request_id: auditLog.correlationId,
      session_id: auditLog.actor.sessionId,

      // Severity
      severity: auditLog.severity.value,

      // Additional fields
      expires_at: auditLog.expiresAt?.toISOString() ?? null,
      source_event_id: auditLog.sourceEventId,
      correlation_id: auditLog.correlationId,
      impersonated_by: auditLog.actor.impersonatedBy,
    }
  }

  /**
   * Convert domain aggregates to batch insert data
   */
  static toBatchInsert(auditLogs: AuditLog[]): ReturnType<typeof AuditLogMapper.toInsert>[] {
    return auditLogs.map(log => AuditLogMapper.toInsert(log))
  }
}
