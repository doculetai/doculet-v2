/**
 * Supabase Audit Log Service
 *
 * Production implementation of the audit log service using Supabase.
 * Persists audit log entries to the audit_logs table.
 */

import { AuditLog } from '@/domain/audit/aggregates/audit-log'
import { AuditAction } from '@/domain/audit/value-objects/audit-action'
import { ResourceType } from '@/domain/audit/value-objects/resource-type'
import { ActorInfo } from '@/domain/audit/value-objects/actor-info'
import { Result } from '@/domain/shared/types'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { SupabaseAuditLogRepository } from '@/infrastructure/persistence/supabase/audit-log-repository'

// ============================================================================
// Types (matches interface in audit-handlers.ts)
// ============================================================================

interface AuditLogEntry {
  eventType: string
  aggregateId: string
  aggregateType: string
  action: string
  resourceType: string
  resourceId: string
  actorId?: string
  description: string
  metadata: Record<string, unknown>
  severity: 'info' | 'warning' | 'critical'
  timestamp: Date
}

// Map from handler action strings to domain action types
// Note: Kept for future reference when mapping actions to audit types
const _ACTION_MAPPING: Record<string, string> = {
  create: 'user.registered', // Default - will be overridden by event type
  verify: 'document.verified',
  suspend: 'user.suspended',
  delete: 'user.deleted',
  login: 'user.logged_in',
  logout: 'user.logged_out',
  reject: 'document.rejected',
  share: 'document.share_link_created',
  read: 'document.share_link_accessed',
  revoke: 'document.share_link_revoked',
  update: 'user.profile_updated',
  approve: 'verification.manual_review_completed',
}
void _ACTION_MAPPING // Suppress unused variable warning

// Map from handler resource types to domain resource types
const RESOURCE_TYPE_MAPPING: Record<string, string> = {
  user: 'User',
  document: 'Document',
  verification: 'Verification',
  wallet: 'Payment',
  transaction: 'Payment',
  subscription: 'Payment',
  sponsorship: 'Sponsorship',
  application: 'User',
  sharelink: 'ShareLink',
  identity: 'Identity',
}

// ============================================================================
// Supabase Audit Log Service
// ============================================================================

export class SupabaseAuditLogService {
  private repository: SupabaseAuditLogRepository | null = null

  private getRepository(): SupabaseAuditLogRepository {
    if (!this.repository) {
      const client = createAdminClient()
      this.repository = new SupabaseAuditLogRepository(client)
    }
    return this.repository
  }

  async create(entry: AuditLogEntry): Promise<void> {
    try {
      // Determine the proper audit action from the event type
      // The eventType already contains the full action (e.g., 'user.registered')
      const actionResult = AuditAction.create(entry.eventType)
      if (!Result.isOk(actionResult)) {
        // If the event type doesn't map to a valid audit action,
        // try to use the action field with the resource type
        const fallbackAction = `${entry.resourceType}.${entry.action.replace('ed', '')}`
        const fallbackResult = AuditAction.create(fallbackAction)
        if (!Result.isOk(fallbackResult)) {
          console.warn(`[AuditLog] Skipping event - no valid action for: ${entry.eventType}`)
          return
        }
      }

      // Map resource type to domain resource type
      const mappedResourceType = RESOURCE_TYPE_MAPPING[entry.resourceType.toLowerCase()] ?? 'User'
      const resourceTypeResult = ResourceType.create(mappedResourceType)
      if (!Result.isOk(resourceTypeResult)) {
        console.warn(`[AuditLog] Invalid resource type: ${entry.resourceType}`)
        return
      }

      // Create actor info - use system if no actor
      const actorResult = ActorInfo.create({
        userId: entry.actorId ?? 'system',
        userRole: entry.actorId ? 'user' : 'system',
      })
      if (!Result.isOk(actorResult)) {
        console.warn(`[AuditLog] Invalid actor info`)
        return
      }

      // Get the valid action result
      const action = Result.isOk(actionResult) ? actionResult.value : AuditAction.fromString(entry.eventType)

      // Create the audit log aggregate
      const auditLogResult = AuditLog.create({
        action,
        actor: actorResult.value,
        resourceType: resourceTypeResult.value,
        resourceId: entry.resourceId,
        resourceName: entry.description,
        sourceEventId: entry.metadata.eventId as string | undefined,
        correlationId: undefined,
        metadata: {
          ...entry.metadata,
          originalEventType: entry.eventType,
          originalAction: entry.action,
        },
      })

      if (!Result.isOk(auditLogResult)) {
        console.warn(`[AuditLog] Failed to create audit log: ${auditLogResult.error.message}`)
        return
      }

      // Save to database
      const repository = this.getRepository()
      const saveResult = await repository.save(auditLogResult.value)

      if (!Result.isOk(saveResult)) {
        console.error(`[AuditLog] Failed to save audit log: ${saveResult.error.message}`)
      } else if (process.env.NODE_ENV === 'development') {
        console.warn(`[AuditLog] Saved: ${entry.eventType} for ${entry.resourceType}/${entry.resourceId}`)
      }
    } catch (error) {
      console.error('[AuditLog] Error creating audit log:', error)
    }
  }
}

// Singleton instance
let instance: SupabaseAuditLogService | null = null

export function getSupabaseAuditLogService(): SupabaseAuditLogService {
  if (!instance) {
    instance = new SupabaseAuditLogService()
  }
  return instance
}
