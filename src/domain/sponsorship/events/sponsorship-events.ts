/**
 * Sponsorship Domain Events
 *
 * Events emitted by the Sponsorship aggregate to notify other contexts
 * of changes in the sponsorship lifecycle.
 * 
 * Using composition pattern instead of class inheritance to work around
 * webpack bundling issues with class inheritance during build-time.
 */

import { BaseDomainEvent, type DomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { SponsorRelationshipType } from '../value-objects/sponsor-relationship'
import type { SponsorshipStatusType } from '../value-objects/sponsorship-status'
import type { CommitmentPeriodType } from '../value-objects/commitment-period'

interface SponsorshipEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Sponsorship created event
 */
export class SponsorshipCreatedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.created' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly relationship: SponsorRelationshipType
  readonly commitmentAmountCents?: number
  readonly commitmentPeriod?: CommitmentPeriodType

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
      relationship: this.relationship,
      commitmentAmountCents: this.commitmentAmountCents,
      commitmentPeriod: this.commitmentPeriod,
    }
  }

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      relationship: SponsorRelationshipType
      commitmentAmountCents?: number
      commitmentPeriod?: CommitmentPeriodType
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.relationship = props.relationship
    this.commitmentAmountCents = props.commitmentAmountCents
    this.commitmentPeriod = props.commitmentPeriod
  }
}

/**
 * Sponsorship accepted event
 */
export class SponsorshipAcceptedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.accepted' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly acceptedAt: Date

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
      acceptedAt: this.acceptedAt.toISOString(),
    }
  }

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      acceptedAt: Date
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.acceptedAt = props.acceptedAt
  }
}

/**
 * Sponsorship declined event
 */
export class SponsorshipDeclinedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.declined' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly declinedAt: Date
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
      sponsorId: this.sponsorId,
      declinedAt: this.declinedAt.toISOString(),
      reason: this.reason,
    }
  }

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      declinedAt: Date
      reason?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.declinedAt = props.declinedAt
    this.reason = props.reason
  }
}

/**
 * Sponsorship revoked event
 */
export class SponsorshipRevokedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.revoked' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly revokedAt: Date
  readonly revokedBy: string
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
      sponsorId: this.sponsorId,
      revokedAt: this.revokedAt.toISOString(),
      revokedBy: this.revokedBy,
      reason: this.reason,
    }
  }

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      revokedAt: Date
      revokedBy: string
      reason?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.revokedAt = props.revokedAt
    this.revokedBy = props.revokedBy
    this.reason = props.reason
  }
}

/**
 * Sponsorship status changed event
 */
export class SponsorshipStatusChangedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.status_changed' as const
  readonly previousStatus: SponsorshipStatusType
  readonly newStatus: SponsorshipStatusType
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
    props: SponsorshipEventProps & {
      previousStatus: SponsorshipStatusType
      newStatus: SponsorshipStatusType
      changedBy?: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}

/**
 * Commitment updated event
 */
export class CommitmentUpdatedEvent implements DomainEvent {
  readonly eventType = 'sponsorship.commitment_updated' as const
  readonly previousAmountCents?: number
  readonly newAmountCents?: number
  readonly previousPeriod?: CommitmentPeriodType
  readonly newPeriod?: CommitmentPeriodType
  readonly updatedBy: string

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
      previousAmountCents: this.previousAmountCents,
      newAmountCents: this.newAmountCents,
      previousPeriod: this.previousPeriod,
      newPeriod: this.newPeriod,
      updatedBy: this.updatedBy,
    }
  }

  constructor(
    props: SponsorshipEventProps & {
      previousAmountCents?: number
      newAmountCents?: number
      previousPeriod?: CommitmentPeriodType
      newPeriod?: CommitmentPeriodType
      updatedBy: string
    }
  ) {
    this._base = new BaseDomainEvent(props)
    this.previousAmountCents = props.previousAmountCents
    this.newAmountCents = props.newAmountCents
    this.previousPeriod = props.previousPeriod
    this.newPeriod = props.newPeriod
    this.updatedBy = props.updatedBy
  }
}
