/**
 * Verification Aggregate Root
 *
 * Manages the lifecycle of a document verification process.
 *
 * Invariants:
 * - Status transitions must follow the state machine
 * - Cannot modify final (terminal) verifications
 * - Trust score must be set before completion
 * - Results must be recorded before final status
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { VerificationId } from '../value-objects/verification-id'
import { VerificationStatus, type VerificationStatusType } from '../value-objects/verification-status'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { VerificationResult, type VerificationStepType } from '../entities/verification-result'
import { FraudSignal } from '../entities/fraud-signal'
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

// ============================================================================
// Types
// ============================================================================

interface CreateVerificationProps {
  documentId: DocumentId
  userId: UserId
  tier: VerificationTier
  institutionId?: string
}

interface ReconstitutedVerificationProps {
  id: VerificationId
  documentId: DocumentId
  userId: UserId
  institutionId: string | null
  status: VerificationStatus
  tier: VerificationTier
  trustScore: TrustScore | null
  riskLevel: RiskLevel | null
  results: VerificationResult[]
  fraudSignals: FraudSignal[]
  requiresManualReview: boolean
  rejectionReason: string | null
  certificateId: string | null
  expiresAt: Date | null
  completedAt: Date | null
  auditInfo: AuditInfo
  version: number
}

// ============================================================================
// Verification Aggregate
// ============================================================================

export class Verification extends AggregateRoot<VerificationId> {
  private _documentId: DocumentId
  private _userId: UserId
  private _institutionId: string | null
  private _status: VerificationStatus
  private _tier: VerificationTier
  private _trustScore: TrustScore | null
  private _riskLevel: RiskLevel | null
  private _results: VerificationResult[]
  private _fraudSignals: FraudSignal[]
  private _requiresManualReview: boolean
  private _rejectionReason: string | null
  private _certificateId: string | null
  private _expiresAt: Date | null
  private _completedAt: Date | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Verification'
  }

  private constructor(
    id: VerificationId,
    props: {
      documentId: DocumentId
      userId: UserId
      institutionId: string | null
      status: VerificationStatus
      tier: VerificationTier
      trustScore: TrustScore | null
      riskLevel: RiskLevel | null
      results: VerificationResult[]
      fraudSignals: FraudSignal[]
      requiresManualReview: boolean
      rejectionReason: string | null
      certificateId: string | null
      expiresAt: Date | null
      completedAt: Date | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._documentId = props.documentId
    this._userId = props.userId
    this._institutionId = props.institutionId
    this._status = props.status
    this._tier = props.tier
    this._trustScore = props.trustScore
    this._riskLevel = props.riskLevel
    this._results = props.results
    this._fraudSignals = props.fraudSignals
    this._requiresManualReview = props.requiresManualReview
    this._rejectionReason = props.rejectionReason
    this._certificateId = props.certificateId
    this._expiresAt = props.expiresAt
    this._completedAt = props.completedAt
    this._auditInfo = props.auditInfo
  }

  // ============================================================================
  // Getters
  // ============================================================================

  get documentId(): DocumentId {
    return this._documentId
  }

  get userId(): UserId {
    return this._userId
  }

  get institutionId(): string | null {
    return this._institutionId
  }

  get status(): VerificationStatus {
    return this._status
  }

  get tier(): VerificationTier {
    return this._tier
  }

  get trustScore(): TrustScore | null {
    return this._trustScore
  }

  get riskLevel(): RiskLevel | null {
    return this._riskLevel
  }

  get results(): readonly VerificationResult[] {
    return this._results
  }

  get fraudSignals(): readonly FraudSignal[] {
    return this._fraudSignals
  }

  get requiresManualReview(): boolean {
    return this._requiresManualReview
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

  get completedAt(): Date | null {
    return this._completedAt
  }

  get auditInfo(): AuditInfo {
    return { ...this._auditInfo }
  }

  get isTerminal(): boolean {
    return this._status.isFinal()
  }

  get canBeModified(): boolean {
    return !this.isTerminal
  }

  get isSuccessful(): boolean {
    return this._status.isSuccessful()
  }

  get hasFraudSignals(): boolean {
    return this._fraudSignals.length > 0
  }

  get highSeverityFraudSignals(): FraudSignal[] {
    return this._fraudSignals.filter(
      (s) => s.severity.value === 'critical' || s.severity.value === 'high'
    )
  }

  // ============================================================================
  // Factory Methods
  // ============================================================================

  static create(props: CreateVerificationProps): Result<Verification, ValidationError> {
    if (!props.documentId) {
      return Result.fail(new ValidationError('Document ID is required', 'documentId'))
    }

    if (!props.userId) {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    if (!props.tier) {
      return Result.fail(new ValidationError('Verification tier is required', 'tier'))
    }

    const id = VerificationId.generate()
    const auditInfo = createAuditInfo(props.userId.value)

    const verification = new Verification(id, {
      documentId: props.documentId,
      userId: props.userId,
      institutionId: props.institutionId ?? null,
      status: VerificationStatus.PENDING,
      tier: props.tier,
      trustScore: null,
      riskLevel: null,
      results: [],
      fraudSignals: [],
      requiresManualReview: false,
      rejectionReason: null,
      certificateId: null,
      expiresAt: null,
      completedAt: null,
      auditInfo,
    })

    return Result.ok(verification)
  }

  static reconstitute(props: ReconstitutedVerificationProps): Verification {
    return new Verification(
      props.id,
      {
        documentId: props.documentId,
        userId: props.userId,
        institutionId: props.institutionId,
        status: props.status,
        tier: props.tier,
        trustScore: props.trustScore,
        riskLevel: props.riskLevel,
        results: props.results,
        fraudSignals: props.fraudSignals,
        requiresManualReview: props.requiresManualReview,
        rejectionReason: props.rejectionReason,
        certificateId: props.certificateId,
        expiresAt: props.expiresAt,
        completedAt: props.completedAt,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // ============================================================================
  // Commands
  // ============================================================================

  /**
   * Start the verification process
   */
  start(): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this._status.isPending()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'in_progress',
          'Verification can only be started from pending status'
        )
      )
    }

    if (!this._status.canTransitionTo(VerificationStatus.IN_PROGRESS)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'in_progress',
          'Invalid state transition'
        )
      )
    }

    const previousStatus = this._status.value
    this._status = VerificationStatus.IN_PROGRESS
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new VerificationStartedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        tier: this._tier.value,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Record a verification step result
   */
  recordResult(result: VerificationResult): Result<void, GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Cannot record result for terminal verification')
      )
    }

    this._results.push(result)
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStepCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        stepType: result.stepType,
        success: result.success,
        confidence: result.confidence.value,
      })
    )

    // Advance status based on result type
    this.advanceStatusBasedOnResult(result)

    return Result.ok(undefined)
  }

  /**
   * Record a fraud signal
   */
  recordFraudSignal(signal: FraudSignal): Result<void, GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Cannot record fraud signal for terminal verification')
      )
    }

    this._fraudSignals.push(signal)

    // Auto-flag for manual review if high severity
    if (signal.severity.value === 'critical' || signal.severity.value === 'high') {
      this._requiresManualReview = true
    }

    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new FraudDetectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        signals: [
          {
            type: signal.signalType,
            severity: signal.severity.value,
            description: signal.description,
          },
        ],
        overallRiskLevel: this._riskLevel?.value ?? 'medium',
        requiresManualReview: this._requiresManualReview,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Calculate and set trust score
   */
  calculateTrustScore(
    score: TrustScore,
    riskLevel: RiskLevel
  ): Result<void, GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Cannot calculate trust score for terminal verification')
      )
    }

    this._trustScore = score
    this._riskLevel = riskLevel
    this._auditInfo = updateAuditInfo(this._auditInfo)

    const confidenceLevel =
      score.value >= 80
        ? 'high'
        : score.value >= 60
          ? 'medium'
          : score.value >= 40
            ? 'low'
            : 'very_low'

    this.addDomainEvent(
      new TrustScoreCalculatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        trustScore: score.value,
        riskLevel: riskLevel.value,
        confidenceLevel,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Complete verification successfully
   */
  complete(certificateId?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Verification is already in a terminal state')
      )
    }

    if (!this._trustScore) {
      return Result.fail(
        new GenericDomainError('Verification', 'Cannot complete verification without trust score')
      )
    }

    if (!this._status.canTransitionTo(VerificationStatus.VERIFIED)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'verified',
          `Cannot transition from ${this._status.value} to verified`
        )
      )
    }

    const previousStatus = this._status.value
    this._status = VerificationStatus.VERIFIED
    this._completedAt = new Date()
    this._certificateId = certificateId ?? null
    // Set expiration to 1 year from now
    this._expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new VerificationCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        trustScore: this._trustScore.value,
        riskLevel: this._riskLevel?.value ?? 'low',
        tier: this._tier.value,
        certificateId,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Reject verification
   */
  reject(reason: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Verification is already in a terminal state')
      )
    }

    if (!this._status.canTransitionTo(VerificationStatus.REJECTED)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'rejected',
          `Cannot transition from ${this._status.value} to rejected`
        )
      )
    }

    const previousStatus = this._status.value
    this._status = VerificationStatus.REJECTED
    this._rejectionReason = reason
    this._completedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new VerificationRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        reason,
        riskLevel: this._riskLevel?.value ?? 'high',
        fraudSignalsCount: this._fraudSignals.length,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Cancel verification
   */
  cancel(reason?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this.isTerminal) {
      return Result.fail(
        new GenericDomainError('Verification', 'Verification is already in a terminal state')
      )
    }

    if (!this._status.canTransitionTo(VerificationStatus.CANCELLED)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'cancelled',
          `Cannot transition from ${this._status.value} to cancelled`
        )
      )
    }

    const previousStatus = this._status.value
    this._status = VerificationStatus.CANCELLED
    if (reason) {
      this._rejectionReason = reason
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Expire verification
   */
  expire(
    expirationReason: 'time_expired' | 'document_updated' | 'policy_change'
  ): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this._status.isSuccessful()) {
      return Result.fail(
        new GenericDomainError('Verification', 'Only successful verifications can expire')
      )
    }

    if (!this._status.canTransitionTo(VerificationStatus.EXPIRED)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'expired',
          `Cannot transition from ${this._status.value} to expired`
        )
      )
    }

    const previousStatus = this._status.value
    this._status = VerificationStatus.EXPIRED
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new VerificationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new VerificationExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Verification',
        version: this.version,
        documentId: this._documentId.value,
        userId: this._userId.value,
        originalTrustScore: this._trustScore?.value ?? 0,
        expirationReason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Flag for manual review
   */
  flagForManualReview(reason?: string): void {
    this._requiresManualReview = true
    if (reason) {
      this._rejectionReason = reason
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  /**
   * Set institution ID
   */
  setInstitutionId(institutionId: string): void {
    this._institutionId = institutionId
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private advanceStatusBasedOnResult(result: VerificationResult): void {
    // Auto-advance status based on completed verification steps
    if (result.isAIResult() && this._status.equals(VerificationStatus.IN_PROGRESS)) {
      if (this._status.canTransitionTo(VerificationStatus.AI_COMPLETE)) {
        const previousStatus = this._status.value
        this._status = VerificationStatus.AI_COMPLETE
        this.addDomainEvent(
          new VerificationStatusChangedEvent({
            aggregateId: this._id.value,
            aggregateType: 'Verification',
            version: this.version,
            documentId: this._documentId.value,
            userId: this._userId.value,
            previousStatus,
            newStatus: this._status.value,
          })
        )
      }
    } else if (result.isBankResult() && this._status.equals(VerificationStatus.AI_COMPLETE)) {
      if (this._status.canTransitionTo(VerificationStatus.BANK_COMPLETE)) {
        const previousStatus = this._status.value
        this._status = VerificationStatus.BANK_COMPLETE
        this.addDomainEvent(
          new VerificationStatusChangedEvent({
            aggregateId: this._id.value,
            aggregateType: 'Verification',
            version: this.version,
            documentId: this._documentId.value,
            userId: this._userId.value,
            previousStatus,
            newStatus: this._status.value,
          })
        )
      }
    } else if (result.isIdentityResult() && this._status.equals(VerificationStatus.BANK_COMPLETE)) {
      if (this._status.canTransitionTo(VerificationStatus.IDENTITY_COMPLETE)) {
        const previousStatus = this._status.value
        this._status = VerificationStatus.IDENTITY_COMPLETE
        this.addDomainEvent(
          new VerificationStatusChangedEvent({
            aggregateId: this._id.value,
            aggregateType: 'Verification',
            version: this.version,
            documentId: this._documentId.value,
            userId: this._userId.value,
            previousStatus,
            newStatus: this._status.value,
          })
        )
      }
    }
  }

  // ============================================================================
  // Queries
  // ============================================================================

  /**
   * Check if verification can be completed
   */
  canComplete(): boolean {
    return (
      !this.isTerminal &&
      this._trustScore !== null &&
      this._status.canTransitionTo(VerificationStatus.VERIFIED)
    )
  }

  /**
   * Check if verification should be auto-rejected
   */
  shouldAutoReject(): boolean {
    return (
      this.highSeverityFraudSignals.length > 0 ||
      (this._trustScore !== null && this._trustScore.value < 30)
    )
  }

  /**
   * Get result by step type
   */
  getResultByStepType(stepType: VerificationStepType): VerificationResult | undefined {
    return this._results.find((r) => r.stepType === stepType)
  }

  /**
   * Check if a step has been completed
   */
  hasCompletedStep(stepType: VerificationStepType): boolean {
    return this._results.some((r) => r.stepType === stepType)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      documentId: this._documentId.value,
      userId: this._userId.value,
      institutionId: this._institutionId,
      status: this._status.value,
      tier: this._tier.value,
      trustScore: this._trustScore?.value ?? null,
      riskLevel: this._riskLevel?.value ?? null,
      resultsCount: this._results.length,
      fraudSignalsCount: this._fraudSignals.length,
      requiresManualReview: this._requiresManualReview,
      rejectionReason: this._rejectionReason,
      certificateId: this._certificateId,
      expiresAt: this._expiresAt?.toISOString() ?? null,
      completedAt: this._completedAt?.toISOString() ?? null,
      isTerminal: this.isTerminal,
      isSuccessful: this.isSuccessful,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}

// Re-export types for convenience
export type { VerificationStatusType }
