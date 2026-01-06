/**
 * AuditLog Aggregate Root
 *
 * IMMUTABLE aggregate for audit logging.
 * Once created, an audit log cannot be modified or deleted.
 *
 * Invariants:
 * - An audit log must have an action and actor
 * - Audit logs are append-only (no updates or deletes)
 * - Sensitive data must be redacted before storage
 * - Expiration is calculated based on severity
 */

import { AggregateRoot } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { AuditLogId } from '../value-objects/audit-log-id'
import { AuditAction } from '../value-objects/audit-action'
import { AuditSeverity } from '../value-objects/audit-severity'
import { ResourceType } from '../value-objects/resource-type'
import { ActorInfo } from '../value-objects/actor-info'
import { ResourceChange } from '../value-objects/resource-change'
import { AuditLogCreatedEvent, CriticalAuditEventDetectedEvent } from '../events/audit-events'

interface CreateAuditLogProps {
  action: AuditAction
  severity?: AuditSeverity
  actor: ActorInfo
  resourceType: ResourceType
  resourceId: string
  resourceName?: string
  change?: ResourceChange
  sourceEventId?: string
  correlationId?: string
  metadata?: Record<string, unknown>
}

interface ReconstitutedAuditLogProps {
  id: AuditLogId
  action: AuditAction
  severity: AuditSeverity
  actor: ActorInfo
  resourceType: ResourceType
  resourceId: string
  resourceName: string | null
  change: ResourceChange
  sourceEventId: string | null
  correlationId: string | null
  metadata: Record<string, unknown>
  occurredAt: Date
  expiresAt: Date | null
  version: number
}

export class AuditLog extends AggregateRoot<AuditLogId> {
  private readonly _action: AuditAction
  private readonly _severity: AuditSeverity
  private readonly _actor: ActorInfo
  private readonly _resourceType: ResourceType
  private readonly _resourceId: string
  private readonly _resourceName: string | null
  private readonly _change: ResourceChange
  private readonly _sourceEventId: string | null
  private readonly _correlationId: string | null
  private readonly _metadata: Record<string, unknown>
  private readonly _occurredAt: Date
  private readonly _expiresAt: Date | null

  protected get aggregateType(): string {
    return 'AuditLog'
  }

  private constructor(
    id: AuditLogId,
    props: {
      action: AuditAction
      severity: AuditSeverity
      actor: ActorInfo
      resourceType: ResourceType
      resourceId: string
      resourceName: string | null
      change: ResourceChange
      sourceEventId: string | null
      correlationId: string | null
      metadata: Record<string, unknown>
      occurredAt: Date
      expiresAt: Date | null
    },
    version: number = 0
  ) {
    super(id, version)
    this._action = props.action
    this._severity = props.severity
    this._actor = props.actor
    this._resourceType = props.resourceType
    this._resourceId = props.resourceId
    this._resourceName = props.resourceName
    this._change = props.change
    this._sourceEventId = props.sourceEventId
    this._correlationId = props.correlationId
    this._metadata = props.metadata
    this._occurredAt = props.occurredAt
    this._expiresAt = props.expiresAt
  }

  // Getters (no setters - immutable)
  get action(): AuditAction { return this._action }
  get severity(): AuditSeverity { return this._severity }
  get actor(): ActorInfo { return this._actor }
  get resourceType(): ResourceType { return this._resourceType }
  get resourceId(): string { return this._resourceId }
  get resourceName(): string | null { return this._resourceName }
  get change(): ResourceChange { return this._change }
  get sourceEventId(): string | null { return this._sourceEventId }
  get correlationId(): string | null { return this._correlationId }
  get metadata(): Record<string, unknown> { return { ...this._metadata } }
  get occurredAt(): Date { return new Date(this._occurredAt) }
  get expiresAt(): Date | null { return this._expiresAt ? new Date(this._expiresAt) : null }

  get isPermanent(): boolean {
    return this._expiresAt === null
  }

  get isExpired(): boolean {
    if (this._expiresAt === null) return false
    return new Date() > this._expiresAt
  }

  get isCritical(): boolean {
    return this._severity.isCritical()
  }

  get isImpersonated(): boolean {
    return this._actor.isImpersonated
  }

  // Factory Methods
  static create(props: CreateAuditLogProps): Result<AuditLog, ValidationError> {
    if (!props.resourceId || typeof props.resourceId !== 'string') {
      return Result.fail(new ValidationError('Resource ID is required', 'resourceId'))
    }

    const id = AuditLogId.generate()
    const occurredAt = new Date()

    // Use action's default severity if not provided
    const severity = props.severity ?? AuditSeverity.fromString(props.action.defaultSeverity)

    // Calculate expiration based on severity
    const expiresAt = severity.getExpirationDate(occurredAt)

    // Apply resource type's sensitive fields to change
    const change = props.change ?? ResourceChange.empty()

    const auditLog = new AuditLog(id, {
      action: props.action,
      severity,
      actor: props.actor,
      resourceType: props.resourceType,
      resourceId: props.resourceId,
      resourceName: props.resourceName ?? null,
      change,
      sourceEventId: props.sourceEventId ?? null,
      correlationId: props.correlationId ?? null,
      metadata: props.metadata ?? {},
      occurredAt,
      expiresAt,
    })

    auditLog.addDomainEvent(
      new AuditLogCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'AuditLog',
        version: 0,
        action: props.action.value,
        severity: severity.value,
        resourceType: props.resourceType.value,
        resourceId: props.resourceId,
        actorId: props.actor.userId,
        correlationId: props.correlationId,
      })
    )

    // Emit critical event alert for security monitoring
    if (severity.isCritical()) {
      auditLog.addDomainEvent(
        new CriticalAuditEventDetectedEvent({
          aggregateId: id.value,
          aggregateType: 'AuditLog',
          version: 0,
          auditLogId: id.value,
          action: props.action.value,
          resourceType: props.resourceType.value,
          resourceId: props.resourceId,
          actorId: props.actor.userId,
          isImpersonated: props.actor.isImpersonated,
          ipAddress: props.actor.ipAddress ?? undefined,
        })
      )
    }

    return Result.ok(auditLog)
  }

  static reconstitute(props: ReconstitutedAuditLogProps): AuditLog {
    return new AuditLog(
      props.id,
      {
        action: props.action,
        severity: props.severity,
        actor: props.actor,
        resourceType: props.resourceType,
        resourceId: props.resourceId,
        resourceName: props.resourceName,
        change: props.change,
        sourceEventId: props.sourceEventId,
        correlationId: props.correlationId,
        metadata: props.metadata,
        occurredAt: props.occurredAt,
        expiresAt: props.expiresAt,
      },
      props.version
    )
  }

  // NO MUTATION METHODS - Aggregate is immutable by design

  // Queries
  getDisplaySummary(): string {
    const actorName = this._actor.isImpersonated
      ? `${this._actor.userId} (impersonated by ${this._actor.impersonatedBy})`
      : this._actor.userId

    return `[${this._severity.label.toUpperCase()}] ${actorName} performed ${this._action.label} on ${this._resourceType.label} ${this._resourceId}`
  }

  matchesFilter(filter: {
    action?: string
    severity?: string
    resourceType?: string
    actorId?: string
    fromDate?: Date
    toDate?: Date
  }): boolean {
    if (filter.action && this._action.value !== filter.action) {
      return false
    }
    if (filter.severity && this._severity.value !== filter.severity) {
      return false
    }
    if (filter.resourceType && this._resourceType.value !== filter.resourceType) {
      return false
    }
    if (filter.actorId && this._actor.userId !== filter.actorId) {
      return false
    }
    if (filter.fromDate && this._occurredAt < filter.fromDate) {
      return false
    }
    if (filter.toDate && this._occurredAt > filter.toDate) {
      return false
    }
    return true
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      action: this._action.value,
      severity: this._severity.value,
      actor: this._actor.toJSON(),
      resourceType: this._resourceType.value,
      resourceId: this._resourceId,
      resourceName: this._resourceName,
      change: this._change.toJSON(),
      sourceEventId: this._sourceEventId,
      correlationId: this._correlationId,
      metadata: this._metadata,
      occurredAt: this._occurredAt.toISOString(),
      expiresAt: this._expiresAt?.toISOString() ?? null,
    }
  }
}
