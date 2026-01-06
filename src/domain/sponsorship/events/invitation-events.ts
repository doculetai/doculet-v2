/**
 * Sponsor Invitation Domain Events
 *
 * Events emitted during the invitation workflow.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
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
export class InvitationSentEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.sent' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly relationship: SponsorRelationshipType
  readonly expiresAt: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      relationship: SponsorRelationshipType
      expiresAt: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.relationship = props.relationship
    this.expiresAt = props.expiresAt
  }
}

/**
 * Invitation accepted event
 */
export class InvitationAcceptedEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.accepted' as const
  readonly studentId: string
  readonly sponsorId: string
  readonly sponsorEmail: string
  readonly sponsorshipId: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorId: string
      sponsorEmail: string
      sponsorshipId: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorId = props.sponsorId
    this.sponsorEmail = props.sponsorEmail
    this.sponsorshipId = props.sponsorshipId
  }
}

/**
 * Invitation declined event
 */
export class InvitationDeclinedEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.declined' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly reason?: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.reason = props.reason
  }
}

/**
 * Invitation expired event
 */
export class InvitationExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.expired' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly expiresAt: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      expiresAt: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.expiresAt = props.expiresAt
  }
}

/**
 * Invitation cancelled event
 */
export class InvitationCancelledEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.cancelled' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly cancelledBy: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      cancelledBy: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.cancelledBy = props.cancelledBy
  }
}

/**
 * Invitation resent event
 */
export class InvitationResentEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.resent' as const
  readonly studentId: string
  readonly sponsorEmail: string
  readonly resendCount: number
  readonly newExpiresAt: string

  constructor(
    props: InvitationEventProps & {
      studentId: string
      sponsorEmail: string
      resendCount: number
      newExpiresAt: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.sponsorEmail = props.sponsorEmail
    this.resendCount = props.resendCount
    this.newExpiresAt = props.newExpiresAt
  }
}

/**
 * Invitation status changed event
 */
export class InvitationStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'invitation.status_changed' as const
  readonly previousStatus: InvitationStatusType
  readonly newStatus: InvitationStatusType

  constructor(
    props: InvitationEventProps & {
      previousStatus: InvitationStatusType
      newStatus: InvitationStatusType
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}
