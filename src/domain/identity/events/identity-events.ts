/**
 * Identity Domain Events
 *
 * Events emitted by the IdentityVerification aggregate.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { IdentityVerificationStatusType } from '../value-objects/verification-status'
import type { IdentityVerificationTypeValue } from '../value-objects/verification-type'
import type { NameMatchLevel } from '../value-objects/name-match-result'

/**
 * Base props for identity events
 */
interface IdentityEventProps {
  aggregateId: string
  aggregateType: string
  version: number
  userId: string
}

/**
 * Fired when identity verification is requested
 */
export class IdentityVerificationRequestedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_requested' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly hasBVN: boolean
  readonly hasNIN: boolean

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      hasBVN: boolean
      hasNIN: boolean
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.hasBVN = props.hasBVN
    this.hasNIN = props.hasNIN
  }
}

/**
 * Fired when identity verification starts processing
 */
export class IdentityVerificationStartedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_started' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly apiProvider: string

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      apiProvider: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.apiProvider = props.apiProvider
  }
}

/**
 * Fired when BVN verification completes
 */
export class BVNVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.bvn_verified' as const
  readonly userId: string
  readonly maskedBVN: string
  readonly nameMatchScore: number
  readonly nameMatchLevel: NameMatchLevel
  readonly verifiedName: string
  readonly dateOfBirth?: string
  readonly phoneNumber?: string

  constructor(
    props: IdentityEventProps & {
      maskedBVN: string
      nameMatchScore: number
      nameMatchLevel: NameMatchLevel
      verifiedName: string
      dateOfBirth?: string
      phoneNumber?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.maskedBVN = props.maskedBVN
    this.nameMatchScore = props.nameMatchScore
    this.nameMatchLevel = props.nameMatchLevel
    this.verifiedName = props.verifiedName
    this.dateOfBirth = props.dateOfBirth
    this.phoneNumber = props.phoneNumber
  }
}

/**
 * Fired when NIN verification completes
 */
export class NINVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.nin_verified' as const
  readonly userId: string
  readonly maskedNIN: string
  readonly nameMatchScore: number
  readonly nameMatchLevel: NameMatchLevel
  readonly verifiedName: string
  readonly dateOfBirth?: string
  readonly gender?: string
  readonly photoUrl?: string

  constructor(
    props: IdentityEventProps & {
      maskedNIN: string
      nameMatchScore: number
      nameMatchLevel: NameMatchLevel
      verifiedName: string
      dateOfBirth?: string
      gender?: string
      photoUrl?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.maskedNIN = props.maskedNIN
    this.nameMatchScore = props.nameMatchScore
    this.nameMatchLevel = props.nameMatchLevel
    this.verifiedName = props.verifiedName
    this.dateOfBirth = props.dateOfBirth
    this.gender = props.gender
    this.photoUrl = props.photoUrl
  }
}

/**
 * Fired when face/liveness verification completes
 */
export class FaceVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.face_verified' as const
  readonly userId: string
  readonly livenessScore: number
  readonly faceMatchScore?: number
  readonly matchedAgainst?: 'bvn' | 'nin'

  constructor(
    props: IdentityEventProps & {
      livenessScore: number
      faceMatchScore?: number
      matchedAgainst?: 'bvn' | 'nin'
    }
  ) {
    super(props)
    this.userId = props.userId
    this.livenessScore = props.livenessScore
    this.faceMatchScore = props.faceMatchScore
    this.matchedAgainst = props.matchedAgainst
  }
}

/**
 * Fired when identity verification completes successfully
 */
export class IdentityVerificationCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_completed' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly overallScore: number
  readonly bvnVerified: boolean
  readonly ninVerified: boolean
  readonly faceVerified: boolean
  readonly verifiedName: string
  readonly completedAt: Date

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      overallScore: number
      bvnVerified: boolean
      ninVerified: boolean
      faceVerified: boolean
      verifiedName: string
      completedAt: Date
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.overallScore = props.overallScore
    this.bvnVerified = props.bvnVerified
    this.ninVerified = props.ninVerified
    this.faceVerified = props.faceVerified
    this.verifiedName = props.verifiedName
    this.completedAt = props.completedAt
  }
}

/**
 * Fired when identity verification fails
 */
export class IdentityVerificationFailedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_failed' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly failureReason: string
  readonly failureCode?: string
  readonly failedStep?: 'bvn' | 'nin' | 'face' | 'api_error'
  readonly canRetry: boolean

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      failureReason: string
      failureCode?: string
      failedStep?: 'bvn' | 'nin' | 'face' | 'api_error'
      canRetry: boolean
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.failureReason = props.failureReason
    this.failureCode = props.failureCode
    this.failedStep = props.failedStep
    this.canRetry = props.canRetry
  }
}

/**
 * Fired when verification session expires
 */
export class IdentityVerificationExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_expired' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly startedAt: Date
  readonly expiredAt: Date
  readonly lastStatus: IdentityVerificationStatusType

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      startedAt: Date
      expiredAt: Date
      lastStatus: IdentityVerificationStatusType
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.startedAt = props.startedAt
    this.expiredAt = props.expiredAt
    this.lastStatus = props.lastStatus
  }
}

/**
 * Fired when verification is retried
 */
export class IdentityVerificationRetriedEvent extends BaseDomainEvent {
  readonly eventType = 'identity.verification_retried' as const
  readonly userId: string
  readonly verificationType: IdentityVerificationTypeValue
  readonly attemptNumber: number
  readonly previousFailureReason?: string

  constructor(
    props: IdentityEventProps & {
      verificationType: IdentityVerificationTypeValue
      attemptNumber: number
      previousFailureReason?: string
    }
  ) {
    super(props)
    this.userId = props.userId
    this.verificationType = props.verificationType
    this.attemptNumber = props.attemptNumber
    this.previousFailureReason = props.previousFailureReason
  }
}
