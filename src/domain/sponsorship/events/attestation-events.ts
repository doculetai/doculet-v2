/**
 * Attestation Domain Events
 *
 * Events emitted by the Attestation aggregate during the attestation workflow.
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { AttestationStatusType } from '../value-objects/attestation-status'

interface AttestationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Attestation created event
 */
export class AttestationCreatedEvent implements DomainEvent {
  readonly eventType = 'attestation.created' as const
  readonly sponsorshipId: string
  readonly documentId: string
  readonly sponsorId: string
  readonly studentId: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorshipId: this.sponsorshipId,
      documentId: this.documentId,
      sponsorId: this.sponsorId,
      studentId: this.studentId,
    }
  }

  constructor(
    props: AttestationEventProps & {
      sponsorshipId: string
      documentId: string
      sponsorId: string
      studentId: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorshipId = props.sponsorshipId
    this.documentId = props.documentId
    this.sponsorId = props.sponsorId
    this.studentId = props.studentId
  }
}

/**
 * Attestation signed event
 */
export class AttestationSignedEvent implements DomainEvent {
  readonly eventType = 'attestation.signed' as const
  readonly sponsorId: string
  readonly documentId: string
  readonly signedAt: string
  readonly ipAddress?: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      sponsorId: this.sponsorId,
      documentId: this.documentId,
      signedAt: this.signedAt,
      ipAddress: this.ipAddress,
    }
  }

  constructor(
    props: AttestationEventProps & {
      sponsorId: string
      documentId: string
      signedAt: string
      ipAddress?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.sponsorId = props.sponsorId
    this.documentId = props.documentId
    this.signedAt = props.signedAt
    this.ipAddress = props.ipAddress
  }
}

/**
 * Attestation approved event
 */
export class AttestationApprovedEvent implements DomainEvent {
  readonly eventType = 'attestation.approved' as const
  readonly approvedBy: string
  readonly documentId: string
  readonly notes?: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      approvedBy: this.approvedBy,
      documentId: this.documentId,
      notes: this.notes,
    }
  }

  constructor(
    props: AttestationEventProps & {
      approvedBy: string
      documentId: string
      notes?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.approvedBy = props.approvedBy
    this.documentId = props.documentId
    this.notes = props.notes
  }
}

/**
 * Attestation flagged for fraud event
 */
export class AttestationFraudFlaggedEvent implements DomainEvent {
  readonly eventType = 'attestation.fraud_flagged' as const
  readonly documentId: string
  readonly flaggedBy: string
  readonly flagReasons: string[]
  readonly riskScore?: number

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      documentId: this.documentId,
      flaggedBy: this.flaggedBy,
      flagReasons: this.flagReasons,
      riskScore: this.riskScore,
    }
  }

  constructor(
    props: AttestationEventProps & {
      documentId: string
      flaggedBy: string
      flagReasons: string[]
      riskScore?: number
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.documentId = props.documentId
    this.flaggedBy = props.flaggedBy
    this.flagReasons = props.flagReasons
    this.riskScore = props.riskScore
  }
}

/**
 * Attestation rejected event
 */
export class AttestationRejectedEvent implements DomainEvent {
  readonly eventType = 'attestation.rejected' as const
  readonly rejectedBy: string
  readonly documentId: string
  readonly reason: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      rejectedBy: this.rejectedBy,
      documentId: this.documentId,
      reason: this.reason,
    }
  }

  constructor(
    props: AttestationEventProps & {
      rejectedBy: string
      documentId: string
      reason: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.rejectedBy = props.rejectedBy
    this.documentId = props.documentId
    this.reason = props.reason
  }
}

/**
 * Attestation expired event
 */
export class AttestationExpiredEvent implements DomainEvent {
  readonly eventType = 'attestation.expired' as const
  readonly documentId: string
  readonly expiredAt: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      documentId: this.documentId,
      expiredAt: this.expiredAt,
    }
  }

  constructor(
    props: AttestationEventProps & {
      documentId: string
      expiredAt: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.documentId = props.documentId
    this.expiredAt = props.expiredAt
  }
}

/**
 * Attestation status changed event
 */
export class AttestationStatusChangedEvent implements DomainEvent {
  readonly eventType = 'attestation.status_changed' as const
  readonly previousStatus: AttestationStatusType
  readonly newStatus: AttestationStatusType
  readonly changedBy?: string

  private readonly _base: BaseDomainEvent

  get eventId(): string { return this._base.eventId }
  get occurredAt(): Date { return this._base.occurredAt }
  get aggregateId(): string { return this._base.aggregateId }
  get aggregateType(): string { return this._base.aggregateType }
  get correlationId(): string | undefined { return this._base.correlationId }
  get causationId(): string | undefined { return this._base.causationId }
  get version(): number | undefined { return this._base.version }
  get schemaVersion(): number { return this._base.schemaVersion }

  toJSON(): Record<string, unknown> {
    return {
      ...this._base.toJSON(),
      eventType: this.eventType,
      previousStatus: this.previousStatus,
      newStatus: this.newStatus,
      changedBy: this.changedBy,
    }
  }

  constructor(
    props: AttestationEventProps & {
      previousStatus: AttestationStatusType
      newStatus: AttestationStatusType
      changedBy?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}
