/**
 * Fraud Detection Aggregate Root
 *
 * Aggregates fraud signals from multiple sources and calculates overall risk.
 * This is a separate bounded context from verification to allow cross-domain
 * fraud detection (payments, identity, documents, etc.).
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { EntityId } from '@/domain/shared/entities/entity'
import { FraudSignal } from '../entities/fraud-signal'
import { FraudScore } from '../value-objects/fraud-score'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'

/**
 * Context where fraud was detected
 */
export type FraudContext = 
  | 'verification'
  | 'payment'
  | 'identity'
  | 'document'
  | 'sponsorship'
  | 'application'
  | 'other'

interface CreateFraudDetectionProps {
  context: FraudContext
  resourceId: string
  userId: string
  initialSignals?: FraudSignal[]
}

interface ReconstituteFraudDetectionProps {
  id: EntityId
  context: FraudContext
  resourceId: string
  userId: string
  signals: FraudSignal[]
  fraudScore: FraudScore
  riskLevel: RiskLevel
  requiresReview: boolean
  reviewedAt?: Date
  reviewedBy?: string
  reviewDecision?: 'cleared' | 'blocked'
  auditInfo: AuditInfo
  version: number
}

export class FraudDetection extends AggregateRoot<EntityId> {
  private _context: FraudContext
  private _resourceId: string
  private _userId: string
  private _signals: FraudSignal[]
  private _fraudScore: FraudScore
  private _riskLevel: RiskLevel
  private _requiresReview: boolean
  private _reviewedAt?: Date
  private _reviewedBy?: string
  private _reviewDecision?: 'cleared' | 'blocked'
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'FraudDetection'
  }

  private constructor(props: ReconstituteFraudDetectionProps) {
    super(props.id, props.version)
    this._context = props.context
    this._resourceId = props.resourceId
    this._userId = props.userId
    this._signals = [...props.signals]
    this._fraudScore = props.fraudScore
    this._riskLevel = props.riskLevel
    this._requiresReview = props.requiresReview
    this._reviewedAt = props.reviewedAt
    this._reviewedBy = props.reviewedBy
    this._reviewDecision = props.reviewDecision
    this._auditInfo = props.auditInfo
  }

  // Getters
  get context(): FraudContext { return this._context }
  get resourceId(): string { return this._resourceId }
  get userId(): string { return this._userId }
  get signals(): ReadonlyArray<FraudSignal> { return [...this._signals] }
  get fraudScore(): FraudScore { return this._fraudScore }
  get riskLevel(): RiskLevel { return this._riskLevel }
  get requiresReview(): boolean { return this._requiresReview }
  get reviewedAt(): Date | undefined { return this._reviewedAt }
  get reviewedBy(): string | undefined { return this._reviewedBy }
  get reviewDecision(): 'cleared' | 'blocked' | undefined { return this._reviewDecision }

  /**
   * Add a new fraud signal and recalculate score
   */
  addSignal(signal: FraudSignal): Result<void, ValidationError> {
    this._signals.push(signal)
    this._auditInfo = updateAuditInfo(this._auditInfo)

    // Recalculate fraud score
    const scoreResult = FraudScore.fromSignals(this._signals)
    if (!Result.isOk(scoreResult)) {
      return Result.fail(scoreResult.error)
    }

    this._fraudScore = scoreResult.value
    this._riskLevel = this.determineRiskLevel(this._fraudScore)
    this._requiresReview = this._fraudScore.requiresManualReview()

    return Result.ok(undefined)
  }

  /**
   * Aggregate signals from multiple sources
   */
  aggregateSignals(signals: FraudSignal[]): Result<void, ValidationError> {
    for (const signal of signals) {
      const result = this.addSignal(signal)
      if (!Result.isOk(result)) {
        return result
      }
    }
    return Result.ok(undefined)
  }

  /**
   * Mark as reviewed
   */
  markReviewed(reviewedBy: string, decision: 'cleared' | 'blocked'): Result<void, ValidationError> {
    if (this._reviewedAt) {
      return Result.fail(
        new ValidationError('Fraud detection has already been reviewed', 'reviewedAt')
      )
    }

    this._reviewedAt = new Date()
    this._reviewedBy = reviewedBy
    this._reviewDecision = decision
    this._requiresReview = false
    this._auditInfo = updateAuditInfo(this._auditInfo, reviewedBy)

    return Result.ok(undefined)
  }

  /**
   * Determine risk level from fraud score
   */
  private determineRiskLevel(score: FraudScore): RiskLevel {
    const level = score.riskLevel
    switch (level) {
      case 'critical':
        return RiskLevel.CRITICAL
      case 'high':
        return RiskLevel.HIGH
      case 'medium':
        return RiskLevel.MEDIUM
      default:
        return RiskLevel.LOW
    }
  }

  /**
   * Factory method
   */
  static create(props: CreateFraudDetectionProps): Result<FraudDetection, ValidationError> {
    const id = EntityId.generate()
    const auditInfo = createAuditInfo(props.userId)

    const initialSignals = props.initialSignals ?? []
    const scoreResult = FraudScore.fromSignals(initialSignals)
    if (!Result.isOk(scoreResult)) {
      return Result.fail(scoreResult.error)
    }

    const fraudScore = scoreResult.value
    const riskLevel = fraudScore.isCritical()
      ? RiskLevel.CRITICAL
      : fraudScore.isHigh()
        ? RiskLevel.HIGH
        : fraudScore.requiresManualReview()
          ? RiskLevel.MEDIUM
          : RiskLevel.LOW

    return Result.ok(
      new FraudDetection({
        id,
        context: props.context,
        resourceId: props.resourceId,
        userId: props.userId,
        signals: initialSignals,
        fraudScore,
        riskLevel,
        requiresReview: fraudScore.requiresManualReview(),
        auditInfo,
        version: 0,
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: ReconstituteFraudDetectionProps): FraudDetection {
    return new FraudDetection(props)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      context: this._context,
      resourceId: this._resourceId,
      userId: this._userId,
      signals: this._signals.map((s) => s.toJSON()),
      fraudScore: this._fraudScore.score,
      riskLevel: this._riskLevel.value,
      requiresReview: this._requiresReview,
      reviewedAt: this._reviewedAt?.toISOString(),
      reviewedBy: this._reviewedBy,
      reviewDecision: this._reviewDecision,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}

