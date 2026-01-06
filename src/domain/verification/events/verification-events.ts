/**
 * Verification Domain Events
 *
 * Events emitted by the Verification aggregate to notify other contexts
 * of important changes in the verification lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import { type RiskLevelType } from '@/domain/shared/value-objects/risk-level'
import { type VerificationTierType } from '@/domain/shared/value-objects/verification-tier'
import { type FraudSignalType } from '../entities/fraud-signal'
import { type VerificationStepType } from '../entities/verification-result'
import { type VerificationStatusType } from '../value-objects/verification-status'

/**
 * Base props for verification events
 */
interface VerificationEventProps {
  aggregateId: string
  aggregateType: string
  version: number
  documentId: string
  userId: string
}

/**
 * Verification started event
 */
export class VerificationStartedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.started' as const
  readonly documentId: string
  readonly userId: string
  readonly tier: VerificationTierType

  constructor(
    props: VerificationEventProps & {
      tier: VerificationTierType
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.tier = props.tier
  }
}

/**
 * Verification step completed event
 */
export class VerificationStepCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.step_completed' as const
  readonly documentId: string
  readonly userId: string
  readonly stepType: VerificationStepType
  readonly success: boolean
  readonly confidence: number

  constructor(
    props: VerificationEventProps & {
      stepType: VerificationStepType
      success: boolean
      confidence: number
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.stepType = props.stepType
    this.success = props.success
    this.confidence = props.confidence
  }
}

/**
 * Trust score calculated event
 */
export class TrustScoreCalculatedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.trust_score_calculated' as const
  readonly documentId: string
  readonly userId: string
  readonly trustScore: number
  readonly riskLevel: RiskLevelType
  readonly confidenceLevel: 'high' | 'medium' | 'low' | 'very_low'

  constructor(
    props: VerificationEventProps & {
      trustScore: number
      riskLevel: RiskLevelType
      confidenceLevel: 'high' | 'medium' | 'low' | 'very_low'
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.trustScore = props.trustScore
    this.riskLevel = props.riskLevel
    this.confidenceLevel = props.confidenceLevel
  }
}

/**
 * Fraud detected event
 */
export class FraudDetectedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.fraud_detected' as const
  readonly documentId: string
  readonly userId: string
  readonly signals: Array<{
    type: FraudSignalType
    severity: RiskLevelType
    description: string
  }>
  readonly overallRiskLevel: RiskLevelType
  readonly requiresManualReview: boolean

  constructor(
    props: VerificationEventProps & {
      signals: Array<{
        type: FraudSignalType
        severity: RiskLevelType
        description: string
      }>
      overallRiskLevel: RiskLevelType
      requiresManualReview: boolean
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.signals = props.signals
    this.overallRiskLevel = props.overallRiskLevel
    this.requiresManualReview = props.requiresManualReview
  }
}

/**
 * Verification completed event (success)
 */
export class VerificationCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.completed' as const
  readonly documentId: string
  readonly userId: string
  readonly trustScore: number
  readonly riskLevel: RiskLevelType
  readonly tier: VerificationTierType
  readonly certificateId?: string

  constructor(
    props: VerificationEventProps & {
      trustScore: number
      riskLevel: RiskLevelType
      tier: VerificationTierType
      certificateId?: string
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.trustScore = props.trustScore
    this.riskLevel = props.riskLevel
    this.tier = props.tier
    this.certificateId = props.certificateId
  }
}

/**
 * Verification rejected event (failure)
 */
export class VerificationRejectedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.rejected' as const
  readonly documentId: string
  readonly userId: string
  readonly reason: string
  readonly riskLevel: RiskLevelType
  readonly fraudSignalsCount: number

  constructor(
    props: VerificationEventProps & {
      reason: string
      riskLevel: RiskLevelType
      fraudSignalsCount: number
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.reason = props.reason
    this.riskLevel = props.riskLevel
    this.fraudSignalsCount = props.fraudSignalsCount
  }
}

/**
 * Verification expired event
 */
export class VerificationExpiredEvent extends BaseDomainEvent {
  readonly eventType = 'verification.expired' as const
  readonly documentId: string
  readonly userId: string
  readonly originalTrustScore: number
  readonly expirationReason: 'time_expired' | 'document_updated' | 'policy_change'

  constructor(
    props: VerificationEventProps & {
      originalTrustScore: number
      expirationReason: 'time_expired' | 'document_updated' | 'policy_change'
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.originalTrustScore = props.originalTrustScore
    this.expirationReason = props.expirationReason
  }
}

/**
 * Verification status changed event
 */
export class VerificationStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'verification.status_changed' as const
  readonly documentId: string
  readonly userId: string
  readonly previousStatus: VerificationStatusType
  readonly newStatus: VerificationStatusType

  constructor(
    props: VerificationEventProps & {
      previousStatus: VerificationStatusType
      newStatus: VerificationStatusType
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.userId = props.userId
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
  }
}

/**
 * Type union of all verification events
 */
export type VerificationEvent =
  | VerificationStartedEvent
  | VerificationStepCompletedEvent
  | TrustScoreCalculatedEvent
  | FraudDetectedEvent
  | VerificationCompletedEvent
  | VerificationRejectedEvent
  | VerificationExpiredEvent
  | VerificationStatusChangedEvent
