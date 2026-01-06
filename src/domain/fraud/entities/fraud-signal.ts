/**
 * Fraud Signal Entity
 *
 * Represents a detected fraud indicator.
 * Multiple signals contribute to overall risk assessment.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { FraudSignalType } from '../value-objects/fraud-signal-type'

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

  isCritical(): boolean {
    return this._severity.equals(RiskLevel.CRITICAL)
  }

  requiresManualReview(): boolean {
    return this._severity.requiresManualReview()
  }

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

  static reconstitute(props: FraudSignalProps): FraudSignal {
    return new FraudSignal(props)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      signalType: this._signalType.value,
      severity: this._severity.value,
      description: this._description,
      evidence: this._evidence,
      detectedAt: this._detectedAt.toISOString(),
      source: this._source,
    }
  }
}

