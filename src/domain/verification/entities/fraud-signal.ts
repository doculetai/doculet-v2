/**
 * FraudSignal Entity
 *
 * Represents a detected fraud indicator during verification.
 * Multiple signals contribute to overall risk assessment.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'

export type FraudSignalType =
  | 'document_tampering'
  | 'identity_mismatch'
  | 'balance_inconsistency'
  | 'suspicious_transactions'
  | 'velocity_abuse'
  | 'duplicate_submission'
  | 'blacklist_match'
  | 'ip_anomaly'
  | 'device_fingerprint'
  | 'behavioral_anomaly'
  | 'data_inconsistency'
  | 'other'

interface FraudSignalProps {
  id: EntityId
  signalType: FraudSignalType
  severity: RiskLevel
  description: string
  evidence?: Record<string, unknown>
  detectedAt: Date
  source: string
}

export class FraudSignal extends Entity<EntityId> {
  private readonly _signalType: FraudSignalType
  private readonly _severity: RiskLevel
  private readonly _description: string
  private readonly _evidence?: Record<string, unknown>
  private readonly _detectedAt: Date
  private readonly _source: string

  private constructor(props: FraudSignalProps) {
    super(props.id)
    this._signalType = props.signalType
    this._severity = props.severity
    this._description = props.description
    this._evidence = props.evidence
    this._detectedAt = props.detectedAt
    this._source = props.source
  }

  // Getters
  get signalType(): FraudSignalType {
    return this._signalType
  }

  get severity(): RiskLevel {
    return this._severity
  }

  get description(): string {
    return this._description
  }

  get evidence(): Record<string, unknown> | undefined {
    return this._evidence ? { ...this._evidence } : undefined
  }

  get detectedAt(): Date {
    return this._detectedAt
  }

  get source(): string {
    return this._source
  }

  /**
   * Check if this is a critical signal requiring immediate attention
   */
  isCritical(): boolean {
    return this._severity.equals(RiskLevel.CRITICAL)
  }

  /**
   * Check if this signal requires manual review
   */
  requiresManualReview(): boolean {
    return this._severity.requiresManualReview()
  }

  /**
   * Factory method to create a fraud signal
   */
  static create(props: {
    signalType: FraudSignalType
    severity: RiskLevel
    description: string
    evidence?: Record<string, unknown>
    source: string
  }): FraudSignal {
    return new FraudSignal({
      id: EntityId.generate(),
      ...props,
      detectedAt: new Date(),
    })
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(props: FraudSignalProps): FraudSignal {
    return new FraudSignal(props)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      signalType: this._signalType,
      severity: this._severity.value,
      description: this._description,
      evidence: this._evidence,
      detectedAt: this._detectedAt.toISOString(),
      source: this._source,
    }
  }
}

/**
 * Fraud signal weights for risk calculation
 */
export const FRAUD_SIGNAL_WEIGHTS: Record<FraudSignalType, number> = {
  document_tampering: 0.9,
  identity_mismatch: 0.85,
  blacklist_match: 1.0,
  balance_inconsistency: 0.7,
  suspicious_transactions: 0.75,
  velocity_abuse: 0.6,
  duplicate_submission: 0.5,
  ip_anomaly: 0.4,
  device_fingerprint: 0.35,
  behavioral_anomaly: 0.5,
  data_inconsistency: 0.6,
  other: 0.3,
}
