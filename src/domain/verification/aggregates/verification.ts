/**
 * Verification Aggregate Root
 *
 * The core domain model for document verification.
 * Orchestrates the verification process, calculates trust scores,
 * and manages fraud detection across multiple verification tiers.
 */

import { AggregateRoot, type AuditInfo, createAuditInfo, updateAuditInfo } from '@/domain/shared/entities/aggregate-root'
import { TrustScore, type TrustFactor } from '@/domain/shared/value-objects/trust-score'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { Result } from '@/domain/shared/types/result'
import { InvalidStateTransitionError } from '@/domain/shared/errors/domain-errors'
import { UserId } from '@/domain/shared/value-objects/user-id'

import { VerificationId } from '../value-objects/verification-id'
import { VerificationStatus } from '../value-objects/verification-status'
import { VerificationResult, type VerificationStepType } from '../entities/verification-result'
import { FraudSignal, FRAUD_SIGNAL_WEIGHTS } from '../entities/fraud-signal'
import {
  VerificationStartedEvent,
  VerificationStepCompletedEvent,
  TrustScoreCalculatedEvent,
  FraudDetectedEvent,
  VerificationCompletedEvent,
  VerificationRejectedEvent,
  VerificationExpiredEvent,
  VerificationStatusChangedEvent,
} from '../events/verification-events'

/**
 * Document ID type (referenced from Document context)
 */
interface DocumentId {
  value: string
}

/**
 * Props for creating a new Verification
 */
interface CreateVerificationProps {
  documentId: DocumentId
  userId: UserId
  tier: VerificationTier
}

/**
 * Props for reconstituting a Verification from persistence
 */
interface ReconstituteVerificationProps {
  id: VerificationId
  documentId: DocumentId
  userId: UserId
  tier: VerificationTier
  status: VerificationStatus
  trustScore: TrustScore | null
  riskLevel: RiskLevel
  results: VerificationResult[]
  fraudSignals: FraudSignal[]
  rejectionReason: string | null
  certificateId: string | null
  expiresAt: Date | null
  audit: AuditInfo
  version: number
}

/**
 * Verification Aggregate Root
 */
export class Verification extends AggregateRoot<VerificationId> {
  private _documentId: DocumentId
  private _userId: UserId
  private _tier: VerificationTier
  private _status: VerificationStatus
  private _trustScore: TrustScore | null
  private _riskLevel: RiskLevel
  private _results: VerificationResult[]
  private _fraudSignals: FraudSignal[]
  private _rejectionReason: string | null
  private _certificateId: string | null
  private _expiresAt: Date | null
  private _audit: AuditInfo

  private constructor(props: ReconstituteVerificationProps) {
    super(props.id, props.version)
    this._documentId = props.documentId
    this._userId = props.userId
    this._tier = props.tier
    this._status = props.status
    this._trustScore = props.trustScore
    this._riskLevel = props.riskLevel
    this._results = props.results
    this._fraudSignals = props.fraudSignals
    this._rejectionReason = props.rejectionReason
    this._certificateId = props.certificateId
    this._expiresAt = props.expiresAt
    this._audit = props.audit
  }

  // ─────────────────────────────────────────────────────────────
  // Getters
  // ─────────────────────────────────────────────────────────────

  protected get aggregateType(): string {
    return 'Verification'
  }

  get documentId(): DocumentId {
    return this._documentId
  }

  get userId(): UserId {
    return this._userId
  }

  get tier(): VerificationTier {
    return this._tier
  }

  get status(): VerificationStatus {
    return this._status
  }

  get trustScore(): TrustScore | null {
    return this._trustScore
  }

  get riskLevel(): RiskLevel {
    return this._riskLevel
  }

  get results(): ReadonlyArray<VerificationResult> {
    return [...this._results]
  }

  get fraudSignals(): ReadonlyArray<FraudSignal> {
    return [...this._fraudSignals]
  }

  get rejectionReason(): string | null {
    return this._rejectionReason
  }

  get certificateId(): string | null {
    return this._certificateId
  }

  get expiresAt(): Date | null {
    return this._expiresAt
  }

  get audit(): AuditInfo {
    return this._audit
  }

  // ─────────────────────────────────────────────────────────────
  // Factory Methods
  // ─────────────────────────────────────────────────────────────

  /**
   * Create a new verification
   */
  static create(props: CreateVerificationProps): Verification {
    const verification = new Verification({
      id: VerificationId.generate(),
      documentId: props.documentId,
      userId: props.userId,
      tier: props.tier,
      status: VerificationStatus.PENDING,
      trustScore: null,
      riskLevel: RiskLevel.LOW,
      results: [],
      fraudSignals: [],
      rejectionReason: null,
      certificateId: null,
      expiresAt: null,
      audit: createAuditInfo(props.userId.value),
      version: 0,
    })

    verification.addDomainEvent(
      new VerificationStartedEvent({
        aggregateId: verification.id.value,
        aggregateType: 'Verification',
        version: 0,
        documentId: props.documentId.value,
        userId: props.userId.value,
        tier: props.tier.value,
      })
    )

    return verification
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstituteVerificationProps): Verification {
    return new Verification(props)
  }

  // ─────────────────────────────────────────────────────────────
  // Commands (State-changing operations)
  // ─────────────────────────────────────────────────────────────

  /**
   * Start the verification process
   */
  start(): Result<void, InvalidStateTransitionError> {
    const newStatus = VerificationStatus.IN_PROGRESS

    if (!this._status.canTransitionTo(newStatus)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          newStatus.value,
          'Cannot start verification from current state'
        )
      )
    }

    this.transitionStatus(newStatus)
    return Result.ok(undefined)
  }

  /**
   * Record a verification step result
   */
  recordResult(result: VerificationResult): void {
    this._results.push(result)
    this._audit = updateAuditInfo(this._audit)

    this.addDomainEvent(
      new VerificationStepCompletedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        stepType: result.stepType,
        success: result.success,
        confidence: result.confidence.value,
      })
    )

    // Auto-transition status based on completed steps
    this.updateStatusFromResults()
  }

  /**
   * Record a fraud signal
   */
  recordFraudSignal(signal: FraudSignal): void {
    this._fraudSignals.push(signal)
    this._audit = updateAuditInfo(this._audit)

    // Recalculate risk level
    this.recalculateRiskLevel()

    // Emit fraud detected event if this is a significant signal
    if (signal.severity.isDangerous()) {
      this.addDomainEvent(
        new FraudDetectedEvent({
          aggregateId: this.id.value,
          aggregateType: 'Verification',
          version: this.version,
          documentId: this._documentId.value,
          userId: this._userId.value,
          signals: this._fraudSignals.map((s) => ({
            type: s.signalType,
            severity: s.severity.value,
            description: s.description,
          })),
          overallRiskLevel: this._riskLevel.value,
          requiresManualReview: this._riskLevel.requiresManualReview(),
        })
      )
    }
  }

  /**
   * Calculate the final trust score
   */
  calculateTrustScore(): TrustScore {
    const factors: TrustFactor[] = []

    // AI Analysis factor
    const aiResults = this._results.filter((r) => r.isAIResult())
    if (aiResults.length > 0) {
      const avgAiScore = aiResults.reduce((sum, r) => sum + r.confidence.value, 0) / aiResults.length
      factors.push({
        name: 'AI Analysis',
        weight: 0.4,
        score: avgAiScore,
        maxScore: 100,
      })
    }

    // Bank Verification factor
    const bankResults = this._results.filter((r) => r.isBankResult() && r.success)
    if (this._tier.requiresBankVerification()) {
      const bankScore = bankResults.length > 0
        ? bankResults.reduce((sum, r) => sum + r.confidence.value, 0) / bankResults.length
        : 0
      factors.push({
        name: 'Bank Verification',
        weight: 0.35,
        score: bankScore,
        maxScore: 100,
      })
    }

    // Identity Verification factor
    const identityResults = this._results.filter((r) => r.isIdentityResult() && r.success)
    if (this._tier.requiresIdentityVerification()) {
      const identityScore = identityResults.length > 0
        ? identityResults.reduce((sum, r) => sum + r.confidence.value, 0) / identityResults.length
        : 0
      factors.push({
        name: 'Identity Verification',
        weight: 0.25,
        score: identityScore,
        maxScore: 100,
      })
    }

    // Fraud penalty
    if (this._fraudSignals.length > 0) {
      const fraudPenalty = this.calculateFraudPenalty()
      factors.push({
        name: 'Fraud Penalty',
        weight: fraudPenalty,
        score: 0,
        maxScore: 100,
      })
    }

    this._trustScore = TrustScore.calculate(factors)
    this._riskLevel = RiskLevel.fromTrustScore(this._trustScore.value)
    this._audit = updateAuditInfo(this._audit)

    this.addDomainEvent(
      new TrustScoreCalculatedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        trustScore: this._trustScore.value,
        riskLevel: this._riskLevel.value,
        confidenceLevel: this._trustScore.confidenceLevel,
      })
    )

    return this._trustScore
  }

  /**
   * Complete the verification successfully
   */
  complete(certificateId?: string): Result<void, InvalidStateTransitionError> {
    const newStatus = VerificationStatus.VERIFIED

    if (!this._status.canTransitionTo(newStatus)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          newStatus.value,
          'Cannot complete verification from current state'
        )
      )
    }

    // Calculate final score if not done
    if (!this._trustScore) {
      this.calculateTrustScore()
    }

    // Check if score meets minimum threshold
    if (this._trustScore && this._trustScore.value < 50) {
      return this.reject('Trust score below minimum threshold')
    }

    this._certificateId = certificateId ?? null
    this._expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
    this.transitionStatus(newStatus)

    this.addDomainEvent(
      new VerificationCompletedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        trustScore: this._trustScore?.value ?? 0,
        riskLevel: this._riskLevel.value,
        tier: this._tier.value,
        certificateId: this._certificateId ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reject the verification
   */
  reject(reason: string): Result<void, InvalidStateTransitionError> {
    const newStatus = VerificationStatus.REJECTED

    if (!this._status.canTransitionTo(newStatus)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          newStatus.value,
          'Cannot reject verification from current state'
        )
      )
    }

    this._rejectionReason = reason
    this.transitionStatus(newStatus)

    this.addDomainEvent(
      new VerificationRejectedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        reason,
        riskLevel: this._riskLevel.value,
        fraudSignalsCount: this._fraudSignals.length,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark verification as expired
   */
  expire(reason: 'time_expired' | 'document_updated' | 'policy_change'): Result<void, InvalidStateTransitionError> {
    const newStatus = VerificationStatus.EXPIRED

    if (!this._status.canTransitionTo(newStatus)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          newStatus.value,
          'Cannot expire verification from current state'
        )
      )
    }

    this.transitionStatus(newStatus)

    this.addDomainEvent(
      new VerificationExpiredEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        originalTrustScore: this._trustScore?.value ?? 0,
        expirationReason: reason,
      })
    )

    return Result.ok(undefined)
  }

  // ─────────────────────────────────────────────────────────────
  // Query Methods
  // ─────────────────────────────────────────────────────────────

  /**
   * Check if verification is complete and valid
   */
  isValid(): boolean {
    return (
      this._status.isSuccessful() &&
      this._expiresAt !== null &&
      this._expiresAt > new Date()
    )
  }

  /**
   * Check if manual review is required
   */
  requiresManualReview(): boolean {
    return this._riskLevel.requiresManualReview()
  }

  /**
   * Request manual review with a reason
   */
  requestManualReview(reason: string): Result<void, InvalidStateTransitionError> {
    if (this._status.isFinal()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'manual_review',
          'Cannot request manual review for finalized verification'
        )
      )
    }

    // Escalate risk level to ensure manual review is triggered
    if (!this._riskLevel.requiresManualReview()) {
      this._riskLevel = RiskLevel.HIGH
    }

    this._audit = updateAuditInfo(this._audit)

    // Record as fraud signal for audit trail
    this.recordFraudSignal(
      FraudSignal.create({
        signalType: 'other',
        severity: RiskLevel.HIGH,
        description: `Manual review requested: ${reason}`,
        source: 'manual_review_request',
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Check if all required steps for the tier are complete
   */
  hasCompletedRequiredSteps(): boolean {
    const hasAI = this._results.some((r) => r.isAIResult() && r.success)

    if (!hasAI) return false

    if (this._tier.requiresBankVerification()) {
      const hasBank = this._results.some((r) => r.isBankResult() && r.success)
      if (!hasBank) return false
    }

    if (this._tier.requiresIdentityVerification()) {
      const hasIdentity = this._results.some((r) => r.isIdentityResult() && r.success)
      if (!hasIdentity) return false
    }

    return true
  }

  /**
   * Get the next required verification step
   */
  getNextRequiredStep(): VerificationStepType | null {
    const hasAI = this._results.some((r) => r.isAIResult() && r.success)
    if (!hasAI) return 'ai_analysis'

    if (this._tier.requiresBankVerification()) {
      const hasBank = this._results.some((r) => r.isBankResult() && r.success)
      if (!hasBank) return 'bank_statement_fetch'
    }

    if (this._tier.requiresIdentityVerification()) {
      const hasBVN = this._results.some((r) => r.stepType === 'bvn_verification' && r.success)
      if (!hasBVN) return 'bvn_verification'
    }

    return null
  }

  // ─────────────────────────────────────────────────────────────
  // Private Helpers
  // ─────────────────────────────────────────────────────────────

  private transitionStatus(newStatus: VerificationStatus): void {
    const previousStatus = this._status
    this._status = newStatus
    this._audit = updateAuditInfo(this._audit)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this.id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus: previousStatus.value,
        newStatus: newStatus.value,
      })
    )
  }

  private updateStatusFromResults(): void {
    const hasAI = this._results.some((r) => r.isAIResult() && r.success)
    const hasBank = this._results.some((r) => r.isBankResult() && r.success)
    const hasIdentity = this._results.some((r) => r.isIdentityResult() && r.success)

    if (hasIdentity && this._status.canTransitionTo(VerificationStatus.IDENTITY_COMPLETE)) {
      this.transitionStatus(VerificationStatus.IDENTITY_COMPLETE)
    } else if (hasBank && this._status.canTransitionTo(VerificationStatus.BANK_COMPLETE)) {
      this.transitionStatus(VerificationStatus.BANK_COMPLETE)
    } else if (hasAI && this._status.canTransitionTo(VerificationStatus.AI_COMPLETE)) {
      this.transitionStatus(VerificationStatus.AI_COMPLETE)
    }
  }

  private recalculateRiskLevel(): void {
    if (this._fraudSignals.length === 0) {
      this._riskLevel = RiskLevel.LOW
      return
    }

    // Find the highest severity signal
    const maxSeverity = Math.max(...this._fraudSignals.map((s) => s.severity.severity))

    if (maxSeverity >= 4) {
      this._riskLevel = RiskLevel.CRITICAL
    } else if (maxSeverity >= 3) {
      this._riskLevel = RiskLevel.HIGH
    } else if (maxSeverity >= 2) {
      this._riskLevel = RiskLevel.MEDIUM
    } else {
      this._riskLevel = RiskLevel.LOW
    }
  }

  private calculateFraudPenalty(): number {
    if (this._fraudSignals.length === 0) return 0

    const totalPenalty = this._fraudSignals.reduce((sum, signal) => {
      const weight = FRAUD_SIGNAL_WEIGHTS[signal.signalType] ?? 0.3
      const severityMultiplier = signal.severity.severity / 4 // Normalize to 0-1
      return sum + weight * severityMultiplier
    }, 0)

    // Cap penalty at 0.5 (50% of score)
    return Math.min(totalPenalty, 0.5)
  }

  // ─────────────────────────────────────────────────────────────
  // Serialization
  // ─────────────────────────────────────────────────────────────

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      documentId: this._documentId.value,
      userId: this._userId.value,
      tier: this._tier.value,
      status: this._status.value,
      trustScore: this._trustScore?.value ?? null,
      riskLevel: this._riskLevel.value,
      results: this._results.map((r) => r.toJSON()),
      fraudSignals: this._fraudSignals.map((s) => s.toJSON()),
      rejectionReason: this._rejectionReason,
      certificateId: this._certificateId,
      expiresAt: this._expiresAt?.toISOString() ?? null,
      audit: {
        createdAt: this._audit.createdAt.toISOString(),
        updatedAt: this._audit.updatedAt.toISOString(),
        createdBy: this._audit.createdBy,
        updatedBy: this._audit.updatedBy,
      },
      version: this.version,
    }
  }
}
