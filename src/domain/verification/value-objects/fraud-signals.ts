/**
 * FraudSignals Value Object (Collection)
 *
 * Represents a collection of fraud signals detected during verification.
 * Provides methods for managing and analyzing fraud indicators.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Types of fraud signals that can be detected
 */
export type FraudSignalType =
  | 'font_mismatch'
  | 'date_anomaly'
  | 'manipulation'
  | 'inconsistency'
  | 'duplicate'
  | 'other'

/**
 * Risk level thresholds for overall risk score
 */
const RISK_THRESHOLDS = {
  HIGH: 70,
  MEDIUM: 40,
} as const

/**
 * A single fraud signal
 */
export interface FraudSignal {
  type: FraudSignalType
  description: string
  confidence: number
  severity: number
  detectedAt: Date
  metadata?: Record<string, unknown>
}

interface FraudSignalsProps {
  signals: FraudSignal[]
  overallRiskScore: number
}

interface FraudSignalJSON {
  type: FraudSignalType
  description: string
  confidence: number
  severity: number
  detectedAt: string
  metadata?: Record<string, unknown>
}

interface FraudSignalsJSON {
  signals: FraudSignalJSON[]
  overallRiskScore: number
}

export class FraudSignals {
  private readonly _signals: FraudSignal[]
  private readonly _overallRiskScore: number

  private constructor(props: FraudSignalsProps) {
    this._signals = [...props.signals]
    this._overallRiskScore = Math.round(props.overallRiskScore * 100) / 100
  }

  /**
   * Get all signals
   */
  get signals(): ReadonlyArray<FraudSignal> {
    return [...this._signals]
  }

  /**
   * Get the overall risk score (0-100)
   */
  get overallRiskScore(): number {
    return this._overallRiskScore
  }

  /**
   * Add a new signal and return a new FraudSignals instance
   */
  add(signal: Omit<FraudSignal, 'detectedAt'> & { detectedAt?: Date }): FraudSignals {
    const newSignal: FraudSignal = {
      ...signal,
      detectedAt: signal.detectedAt || new Date(),
    }

    const newSignals = [...this._signals, newSignal]
    const newRiskScore = this.calculateRiskScore(newSignals)

    return new FraudSignals({
      signals: newSignals,
      overallRiskScore: newRiskScore,
    })
  }

  /**
   * Check if there are any high-risk signals (overall risk > 70)
   */
  hasHighRisk(): boolean {
    return this._overallRiskScore >= RISK_THRESHOLDS.HIGH
  }

  /**
   * Check if there are any medium-risk signals (overall risk 40-70)
   */
  hasMediumRisk(): boolean {
    return (
      this._overallRiskScore >= RISK_THRESHOLDS.MEDIUM &&
      this._overallRiskScore < RISK_THRESHOLDS.HIGH
    )
  }

  /**
   * Get signals by type
   */
  getByType(type: FraudSignalType): FraudSignal[] {
    return this._signals.filter((signal) => signal.type === type)
  }

  /**
   * Get the count of signals
   */
  count(): number {
    return this._signals.length
  }

  /**
   * Check if there are no signals
   */
  isEmpty(): boolean {
    return this._signals.length === 0
  }

  /**
   * Get signals with severity above a threshold
   */
  getHighSeveritySignals(minSeverity: number = 70): FraudSignal[] {
    return this._signals.filter((signal) => signal.severity >= minSeverity)
  }

  /**
   * Get the most severe signal
   */
  getMostSevere(): FraudSignal | undefined {
    if (this._signals.length === 0) return undefined
    return this._signals.reduce((max, signal) =>
      signal.severity > max.severity ? signal : max
    )
  }

  /**
   * Get risk level label
   */
  getRiskLevel(): 'high' | 'medium' | 'low' {
    if (this.hasHighRisk()) return 'high'
    if (this.hasMediumRisk()) return 'medium'
    return 'low'
  }

  /**
   * Calculate risk score from signals
   */
  private calculateRiskScore(signals: FraudSignal[]): number {
    if (signals.length === 0) return 0

    // Weighted average of severity and confidence
    const totalWeight = signals.reduce(
      (sum, s) => sum + s.confidence / 100,
      0
    )

    if (totalWeight === 0) return 0

    const weightedScore = signals.reduce(
      (sum, s) => sum + s.severity * (s.confidence / 100),
      0
    )

    return Math.min(100, weightedScore / totalWeight)
  }

  /**
   * Create FraudSignals with validation
   */
  static create(
    signals: FraudSignal[] = [],
    overallRiskScore?: number
  ): Result<FraudSignals, ValidationError> {
    // Validate signals
    for (const signal of signals) {
      if (signal.confidence < 0 || signal.confidence > 100) {
        return Result.fail(
          new ValidationError('Signal confidence must be between 0 and 100', 'signals')
        )
      }
      if (signal.severity < 0 || signal.severity > 100) {
        return Result.fail(
          new ValidationError('Signal severity must be between 0 and 100', 'signals')
        )
      }
    }

    // Calculate risk score if not provided
    const riskScore =
      overallRiskScore ??
      (signals.length > 0
        ? signals.reduce(
            (sum, s) => sum + s.severity * (s.confidence / 100),
            0
          ) / signals.reduce((sum, s) => sum + s.confidence / 100, 0) || 0
        : 0)

    if (riskScore < 0 || riskScore > 100) {
      return Result.fail(
        new ValidationError('Overall risk score must be between 0 and 100', 'overallRiskScore')
      )
    }

    return Result.ok(
      new FraudSignals({
        signals,
        overallRiskScore: riskScore,
      })
    )
  }

  /**
   * Create FraudSignals from a list of signals
   */
  static fromSignalList(signals: FraudSignal[]): FraudSignals {
    const instance = new FraudSignals({
      signals: [],
      overallRiskScore: 0,
    })

    const riskScore = instance['calculateRiskScore'](signals)

    return new FraudSignals({
      signals,
      overallRiskScore: riskScore,
    })
  }

  /**
   * Reconstitute from JSON
   */
  static fromJSON(json: FraudSignalsJSON): FraudSignals {
    return new FraudSignals({
      signals: json.signals.map((s) => ({
        ...s,
        detectedAt: new Date(s.detectedAt),
      })),
      overallRiskScore: json.overallRiskScore,
    })
  }

  /**
   * Create an empty FraudSignals collection
   */
  static empty(): FraudSignals {
    return new FraudSignals({
      signals: [],
      overallRiskScore: 0,
    })
  }

  /**
   * Check equality with another FraudSignals
   */
  equals(other: FraudSignals): boolean {
    if (this._overallRiskScore !== other._overallRiskScore) {
      return false
    }
    if (this._signals.length !== other._signals.length) {
      return false
    }
    for (let i = 0; i < this._signals.length; i++) {
      const a = this._signals[i]
      const b = other._signals[i]
      if (!a || !b) return false
      if (
        a.type !== b.type ||
        a.description !== b.description ||
        a.confidence !== b.confidence ||
        a.severity !== b.severity
      ) {
        return false
      }
    }
    return true
  }

  /**
   * String representation
   */
  toString(): string {
    return `FraudSignals(count: ${this._signals.length}, risk: ${this._overallRiskScore.toFixed(0)}%)`
  }

  /**
   * JSON serialization
   */
  toJSON(): FraudSignalsJSON {
    return {
      signals: this._signals.map((s) => ({
        type: s.type,
        description: s.description,
        confidence: s.confidence,
        severity: s.severity,
        detectedAt: s.detectedAt.toISOString(),
        metadata: s.metadata,
      })),
      overallRiskScore: this._overallRiskScore,
    }
  }
}
