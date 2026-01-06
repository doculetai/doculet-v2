/**
 * Fraud Score Value Object
 *
 * Represents an aggregated fraud risk score calculated from multiple signals.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { FraudSignal } from '../entities/fraud-signal'
import { FRAUD_SIGNAL_WEIGHTS } from './fraud-signal-type'

/**
 * Risk level thresholds
 */
const RISK_THRESHOLDS = {
  CRITICAL: 90,
  HIGH: 70,
  MEDIUM: 40,
  LOW: 0,
} as const

export type FraudRiskLevel = 'critical' | 'high' | 'medium' | 'low'

export class FraudScore {
  private constructor(
    private readonly _score: number,
    private readonly _signalCount: number
  ) {
    if (_score < 0 || _score > 100) {
      throw new Error('Fraud score must be between 0 and 100')
    }
  }

  get score(): number {
    return this._score
  }

  get signalCount(): number {
    return this._signalCount
  }

  get riskLevel(): FraudRiskLevel {
    if (this._score >= RISK_THRESHOLDS.CRITICAL) return 'critical'
    if (this._score >= RISK_THRESHOLDS.HIGH) return 'high'
    if (this._score >= RISK_THRESHOLDS.MEDIUM) return 'medium'
    return 'low'
  }

  isCritical(): boolean {
    return this._score >= RISK_THRESHOLDS.CRITICAL
  }

  isHigh(): boolean {
    return this._score >= RISK_THRESHOLDS.HIGH
  }

  requiresManualReview(): boolean {
    return this._score >= RISK_THRESHOLDS.MEDIUM
  }

  /**
   * Calculate fraud score from a collection of signals
   */
  static fromSignals(signals: FraudSignal[]): Result<FraudScore, ValidationError> {
    if (signals.length === 0) {
      return Result.ok(new FraudScore(0, 0))
    }

    // Weighted average calculation
    let totalWeight = 0
    let weightedSum = 0

    for (const signal of signals) {
      const signalWeight = FRAUD_SIGNAL_WEIGHTS[signal.signalType.value] ?? 0.3
      // Map RiskLevel severity (1-4) to numeric value (0-100)
      const severityValue = signal.severity.severity * 25 // 1->25, 2->50, 3->75, 4->100
      const confidence = 1.0 // Assume full confidence for now

      const weight = signalWeight * confidence
      totalWeight += weight
      weightedSum += severityValue * weight
    }

    if (totalWeight === 0) {
      return Result.ok(new FraudScore(0, signals.length))
    }

    const score = Math.min(100, weightedSum / totalWeight)

    return Result.ok(new FraudScore(score, signals.length))
  }

  /**
   * Create from a numeric score
   */
  static create(score: number, signalCount: number = 0): Result<FraudScore, ValidationError> {
    if (score < 0 || score > 100) {
      return Result.fail(
        new ValidationError('Fraud score must be between 0 and 100', 'score')
      )
    }

    return Result.ok(new FraudScore(score, signalCount))
  }

  equals(other: FraudScore): boolean {
    return Math.abs(this._score - other._score) < 0.01 && this._signalCount === other._signalCount
  }

  toString(): string {
    return `FraudScore(${this._score.toFixed(1)}%, ${this.riskLevel}, ${this._signalCount} signals)`
  }
}

