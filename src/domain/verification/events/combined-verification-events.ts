/**
 * Combined Verification Domain Events
 *
 * Events emitted by the CombinedVerification aggregate.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { type VerificationModeType } from '../value-objects/verification-mode'
import { type CombinedVerificationStatusType } from '../value-objects/combined-verification-status'

/**
 * Base props for combined verification events
 */
interface CombinedVerificationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
  studentId: string
}

/**
 * Combined verification created event
 */
export class CombinedVerificationCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.created' as const
  readonly studentId: string
  readonly verificationMode: VerificationModeType
  readonly universityIpedsId?: string

  constructor(
    props: CombinedVerificationEventProps & {
      verificationMode: VerificationModeType
      universityIpedsId?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.verificationMode = props.verificationMode
    this.universityIpedsId = props.universityIpedsId
  }
}

/**
 * Mono balance included event
 */
export class MonoBalanceIncludedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.mono_included' as const
  readonly studentId: string
  readonly totalMonoBalanceCents: number
  readonly accountCount: number

  constructor(
    props: CombinedVerificationEventProps & {
      totalMonoBalanceCents: number
      accountCount: number
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.totalMonoBalanceCents = props.totalMonoBalanceCents
    this.accountCount = props.accountCount
  }
}

/**
 * Mono balance excluded event
 */
export class MonoBalanceExcludedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.mono_excluded' as const
  readonly studentId: string

  constructor(props: CombinedVerificationEventProps) {
    super(props)
    this.studentId = props.studentId
  }
}

/**
 * IPEDS comparison performed event
 */
export class IPEDSComparisonPerformedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.ipeds_comparison' as const
  readonly studentId: string
  readonly universityIpedsId: string
  readonly requiredCOACents: number
  readonly verifiedCents: number
  readonly sufficiency: 'sufficient' | 'insufficient'
  readonly gapCents: number

  constructor(
    props: CombinedVerificationEventProps & {
      universityIpedsId: string
      requiredCOACents: number
      verifiedCents: number
      sufficiency: 'sufficient' | 'insufficient'
      gapCents: number
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityIpedsId = props.universityIpedsId
    this.requiredCOACents = props.requiredCOACents
    this.verifiedCents = props.verifiedCents
    this.sufficiency = props.sufficiency
    this.gapCents = props.gapCents
  }
}

/**
 * Combined certificate generated event
 */
export class CombinedCertificateGeneratedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.certificate_generated' as const
  readonly studentId: string
  readonly certificateId: string
  readonly certificateUrl: string
  readonly totalVerifiedCents: number
  readonly verificationMode: VerificationModeType

  constructor(
    props: CombinedVerificationEventProps & {
      certificateId: string
      certificateUrl: string
      totalVerifiedCents: number
      verificationMode: VerificationModeType
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.certificateId = props.certificateId
    this.certificateUrl = props.certificateUrl
    this.totalVerifiedCents = props.totalVerifiedCents
    this.verificationMode = props.verificationMode
  }
}

/**
 * Combined verification status changed event
 */
export class CombinedVerificationStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.combined.status_changed' as const
  readonly studentId: string
  readonly previousStatus: CombinedVerificationStatusType
  readonly newStatus: CombinedVerificationStatusType

  constructor(
    props: CombinedVerificationEventProps & {
      previousStatus: CombinedVerificationStatusType
      newStatus: CombinedVerificationStatusType
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}

