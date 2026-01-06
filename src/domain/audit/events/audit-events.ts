/**
 * Audit Domain Events
 *
 * Events emitted by the AuditLog aggregate.
 * Only one event type exists since audit logs are immutable (create-only).
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { type AuditActionType } from '../value-objects/audit-action'
import { type AuditSeverityType } from '../value-objects/audit-severity'
import { type ResourceTypeValue } from '../value-objects/resource-type'

/**
 * Base props for audit events
 */
interface AuditEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Audit log created event
 *
 * This is the only event for audit logs since they are immutable.
 * No update or delete events exist by design.
 */
export class AuditLogCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'audit.log_created' as const
  readonly action: AuditActionType
  readonly severity: AuditSeverityType
  readonly resourceType: ResourceTypeValue
  readonly resourceId: string
  readonly actorId: string
  readonly correlationId?: string

  constructor(
    props: AuditEventProps & {
      action: AuditActionType
      severity: AuditSeverityType
      resourceType: ResourceTypeValue
      resourceId: string
      actorId: string
      correlationId?: string
    }
  ) {
    super(props)
    this.action = props.action
    this.severity = props.severity
    this.resourceType = props.resourceType
    this.resourceId = props.resourceId
    this.actorId = props.actorId
    this.correlationId = props.correlationId
  }
}

/**
 * Critical audit event detected
 *
 * Emitted when a critical security or compliance event is logged.
 * Used to trigger alerts and notifications.
 */
export class CriticalAuditEventDetectedEvent extends BaseDomainEvent {
  readonly eventType = 'audit.critical_event_detected' as const
  readonly auditLogId: string
  readonly action: AuditActionType
  readonly resourceType: ResourceTypeValue
  readonly resourceId: string
  readonly actorId: string
  readonly isImpersonated: boolean
  readonly ipAddress?: string

  constructor(
    props: AuditEventProps & {
      auditLogId: string
      action: AuditActionType
      resourceType: ResourceTypeValue
      resourceId: string
      actorId: string
      isImpersonated: boolean
      ipAddress?: string
    }
  ) {
    super(props)
    this.auditLogId = props.auditLogId
    this.action = props.action
    this.resourceType = props.resourceType
    this.resourceId = props.resourceId
    this.actorId = props.actorId
    this.isImpersonated = props.isImpersonated
    this.ipAddress = props.ipAddress
  }
}

/**
 * Type union of all audit events
 */
export type AuditEvent = AuditLogCreatedEvent | CriticalAuditEventDetectedEvent
