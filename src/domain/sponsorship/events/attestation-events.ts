/**
 * Attestation Domain Events
 *
 * Events emitted by the Attestation aggregate during the attestation workflow.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { AttestationStatusType } from '../value-objects/attestation-status'

interface AttestationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Attestation created event
 */
export class AttestationCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.created' as const
  readonly sponsorshipId: string
  readonly documentId: string
  readonly sponsorId: string
  readonly studentId: string

  constructor(
    props: AttestationEventProps & {
      sponsorshipId: string
      documentId: string
      sponsorId: string
      studentId: string
    }
  ) {
    super(props)
    this.sponsorshipId = props.sponsorshipId
    this.documentId = props.documentId
    this.sponsorId = props.sponsorId
    this.studentId = props.studentId
  }
}

/**
 * Attestation signed event
 */
export class AttestationSignedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.signed' as const
  readonly sponsorId: string
  readonly documentId: string
  readonly signedAt: string
  readonly ipAddress?: string

  constructor(
    props: AttestationEventProps & {
      sponsorId: string
      documentId: string
      signedAt: string
      ipAddress?: string
    }
  ) {
    super(props)
    this.sponsorId = props.sponsorId
    this.documentId = props.documentId
    this.signedAt = props.signedAt
    this.ipAddress = props.ipAddress
  }
}

/**
 * Attestation approved event
 */
export class AttestationApprovedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.approved' as const
  readonly approvedBy: string
  readonly documentId: string
  readonly notes?: string

  constructor(
    props: AttestationEventProps & {
      approvedBy: string
      documentId: string
      notes?: string
    }
  ) {
    super(props)
    this.approvedBy = props.approvedBy
    this.documentId = props.documentId
    this.notes = props.notes
  }
}

/**
 * Attestation flagged for fraud event
 */
export class AttestationFraudFlaggedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.fraud_flagged' as const
  readonly documentId: string
  readonly flaggedBy: string
  readonly flagReasons: string[]
  readonly riskScore?: number

  constructor(
    props: AttestationEventProps & {
      documentId: string
      flaggedBy: string
      flagReasons: string[]
      riskScore?: number
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.flaggedBy = props.flaggedBy
    this.flagReasons = props.flagReasons
    this.riskScore = props.riskScore
  }
}

/**
 * Attestation rejected event
 */
export class AttestationRejectedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.rejected' as const
  readonly rejectedBy: string
  readonly documentId: string
  readonly reason: string

  constructor(
    props: AttestationEventProps & {
      rejectedBy: string
      documentId: string
      reason: string
    }
  ) {
    super(props)
    this.rejectedBy = props.rejectedBy
    this.documentId = props.documentId
    this.reason = props.reason
  }
}

/**
 * Attestation expired event
 */
export class AttestationExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.expired' as const
  readonly documentId: string
  readonly expiredAt: string

  constructor(
    props: AttestationEventProps & {
      documentId: string
      expiredAt: string
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.expiredAt = props.expiredAt
  }
}

/**
 * Attestation status changed event
 */
export class AttestationStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'attestation.status_changed' as const
  readonly previousStatus: AttestationStatusType
  readonly newStatus: AttestationStatusType
  readonly changedBy?: string

  constructor(
    props: AttestationEventProps & {
      previousStatus: AttestationStatusType
      newStatus: AttestationStatusType
      changedBy?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}
