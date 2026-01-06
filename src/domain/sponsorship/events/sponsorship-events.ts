/**
 * Sponsorship Domain Events
 *
 * Events emitted by the Sponsorship aggregate to notify other contexts
 * of changes in the sponsorship lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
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
export class SponsorshipCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.created' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly relationship: SponsorRelationshipType
  readonly commitmentAmountCents?: number
  readonly commitmentPeriod?: CommitmentPeriodType

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      relationship: SponsorRelationshipType
      commitmentAmountCents?: number
      commitmentPeriod?: CommitmentPeriodType
    }
  ) {
    super(props)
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
export class SponsorshipAcceptedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.accepted' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly invitationId?: string

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      invitationId?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.invitationId = props.invitationId
  }
}

/**
 * Sponsorship declined event
 */
export class SponsorshipDeclinedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.declined' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly reason?: string

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.reason = props.reason
  }
}

/**
 * Sponsorship revoked event
 */
export class SponsorshipRevokedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.revoked' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly revokedBy: string
  readonly reason?: string

  constructor(
    props: SponsorshipEventProps & {
      studentId: string
      sponsorId: string
      revokedBy: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.revokedBy = props.revokedBy
    this.reason = props.reason
  }
}

/**
 * Sponsorship status changed event
 */
export class SponsorshipStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.status_changed' as const
  readonly previousStatus: SponsorshipStatusType
  readonly newStatus: SponsorshipStatusType
  readonly changedBy?: string

  constructor(
    props: SponsorshipEventProps & {
      previousStatus: SponsorshipStatusType
      newStatus: SponsorshipStatusType
      changedBy?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}

/**
 * Commitment updated event
 */
export class CommitmentUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'sponsorship.commitment_updated' as const
  readonly previousAmountCents?: number
  readonly newAmountCents: number
  readonly previousPeriod?: CommitmentPeriodType
  readonly newPeriod: CommitmentPeriodType
  readonly updatedBy: string

  constructor(
    props: SponsorshipEventProps & {
      previousAmountCents?: number
      newAmountCents: number
      previousPeriod?: CommitmentPeriodType
      newPeriod: CommitmentPeriodType
      updatedBy: string
    }
  ) {
    super(props)
    this.previousAmountCents = props.previousAmountCents
    this.newAmountCents = props.newAmountCents
    this.previousPeriod = props.previousPeriod
    this.newPeriod = props.newPeriod
    this.updatedBy = props.updatedBy
  }
}
