/**
 * Sponsor Invitation Domain Events
 *
 * Events emitted during the invitation workflow.
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { SponsorRelationshipType } from '../value-objects/sponsor-relationship'
import type { InvitationStatusType } from '../value-objects/invitation-status'

interface InvitationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Invitation sent event
 */
export class InvitationSentEvent implements DomainEvent {
  readonly eventType = 'invitation.sent' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly relationship: SponsorRelationshipType
  readonly expiresAt: string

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
      studentId: this.studentId,
      sponsorEmail: this.sponsorEmail,
      relationship: this.relationship,
      expiresAt: this.expiresAt,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      relationship: SponsorRelationshipType
      expiresAt: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.relationship = props.relationship
    this.expiresAt = props.expiresAt
  }
}

/**
 * Invitation accepted event
 */
export class InvitationAcceptedEvent implements DomainEvent {
  readonly eventType = 'invitation.accepted' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly sponsorEmail: string
  readonly sponsorshipId: string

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
      studentId: this.studentId,
      sponsorId: this.sponsorId,
      sponsorEmail: this.sponsorEmail,
      sponsorshipId: this.sponsorshipId,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorId: string
      sponsorEmail: string
      sponsorshipId: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.sponsorEmail = props.sponsorEmail
    this.sponsorshipId = props.sponsorshipId
  }
}

/**
 * Invitation declined event
 */
export class InvitationDeclinedEvent implements DomainEvent {
  readonly eventType = 'invitation.declined' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly reason?: string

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
      studentId: this.studentId,
      sponsorEmail: this.sponsorEmail,
      reason: this.reason,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      reason?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.reason = props.reason
  }
}

/**
 * Invitation expired event
 */
export class InvitationExpiredEvent implements DomainEvent {
  readonly eventType = 'invitation.expired' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly expiresAt: string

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
      studentId: this.studentId,
      sponsorEmail: this.sponsorEmail,
      expiresAt: this.expiresAt,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      expiresAt: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.expiresAt = props.expiresAt
  }
}

/**
 * Invitation cancelled event
 */
export class InvitationCancelledEvent implements DomainEvent {
  readonly eventType = 'invitation.cancelled' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly cancelledBy: string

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
      studentId: this.studentId,
      sponsorEmail: this.sponsorEmail,
      cancelledBy: this.cancelledBy,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      cancelledBy: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.cancelledBy = props.cancelledBy
  }
}

/**
 * Invitation resent event
 */
export class InvitationResentEvent implements DomainEvent {
  readonly eventType = 'invitation.resent' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly resendCount: number
  readonly newExpiresAt: string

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
      studentId: this.studentId,
      sponsorEmail: this.sponsorEmail,
      resendCount: this.resendCount,
      newExpiresAt: this.newExpiresAt,
    }
  }

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      resendCount: number
      newExpiresAt: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.resendCount = props.resendCount
    this.newExpiresAt = props.newExpiresAt
  }
}

/**
 * Invitation status changed event
 */
export class InvitationStatusChangedEvent implements DomainEvent {
  readonly eventType = 'invitation.status_changed' as const
  readonly previousStatus: InvitationStatusType
  readonly newStatus: InvitationStatusType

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
    }
  }

  constructor(
    props: InvitationEventProps & {
      previousStatus: InvitationStatusType
      newStatus: InvitationStatusType
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}
