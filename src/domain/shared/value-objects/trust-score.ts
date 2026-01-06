/**
 * TrustScore Value Object
 *
 * Represents the verification trust score (0-100).
 * Used to quantify confidence in document/identity verification.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

/**
 * Confidence level thresholds
 */
export const TRUST_THRESHOLDS = {
  HIGH: 85,
  MEDIUM: 70,
  LOW: 50,
} as const

/**
 * Trust score factors that contribute to the overall score
 */
export interface TrustFactor {
  name: string
  weight: number
  score: number
  maxScore: number
}

export class TrustScore {
  private readonly _value: number
  private readonly _factors: TrustFactor[]

  private constructor(value: number, factors: TrustFactor[] = []) {
    this._value = Math.round(value * 100) / 100 // Round to 2 decimal places
    this._factors = factors
  }

  /**
   * Get the numeric score (0-100)
   */
  get value(): number {
    return this._value
  }

  /**
   * Get the factors that contributed to this score
   */
  get factors(): ReadonlyArray<TrustFactor> {
    return [...this._factors]
  }

  /**
   * High confidence (85+)
   */
  isHighConfidence(): boolean {
    return this._value >= TRUST_THRESHOLDS.HIGH
  }

  /**
   * Medium confidence (70-84)
   */
  isMediumConfidence(): boolean {
    return this._value >= TRUST_THRESHOLDS.MEDIUM && this._value < TRUST_THRESHOLDS.HIGH
  }

  /**
   * Low confidence (50-69)
   */
  isLowConfidence(): boolean {
    return this._value >= TRUST_THRESHOLDS.LOW && this._value < TRUST_THRESHOLDS.MEDIUM
  }

  /**
   * Very low confidence (<50) - likely fraudulent
   */
  isVeryLowConfidence(): boolean {
    return this._value < TRUST_THRESHOLDS.LOW
  }

  /**
   * Get confidence level as string
   */
  get confidenceLevel(): 'high' | 'medium' | 'low' | 'very_low' {
    if (this.isHighConfidence()) return 'high'
    if (this.isMediumConfidence()) return 'medium'
    if (this.isLowConfidence()) return 'low'
    return 'very_low'
  }

  /**
   * Check if score meets minimum threshold
   */
  meetsMinimum(minimum: number): boolean {
    return this._value >= minimum
  }

  /**
   * Create a TrustScore from a number
   */
  static create(value: number): Result<TrustScore, ValidationError> {
    if (!Number.isFinite(value)) {
      return Result.fail(new ValidationError('Trust score must be a valid number', 'trustScore'))
    }

    if (value < 0 || value > 100) {
      return Result.fail(
        new ValidationError('Trust score must be between 0 and 100', 'trustScore')
      )
    }

    return Result.ok(new TrustScore(value))
  }

  /**
   * Calculate trust score from factors
   */
  static calculate(factors: TrustFactor[]): TrustScore {
    if (factors.length === 0) {
      return new TrustScore(0, [])
    }

    const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0)
    const weightedScore = factors.reduce(
      (sum, f) => sum + (f.score / f.maxScore) * f.weight * 100,
      0
    )

    const finalScore = totalWeight > 0 ? weightedScore / totalWeight : 0
    return new TrustScore(finalScore, factors)
  }

  /**
   * Create from trusted source (database)
   */
  static fromNumber(value: number): TrustScore {
    return new TrustScore(Math.max(0, Math.min(100, value)))
  }

  /**
   * Create perfect score
   */
  static perfect(): TrustScore {
    return new TrustScore(100)
  }

  /**
   * Create zero score
   */
  static zero(): TrustScore {
    return new TrustScore(0)
  }

  /**
   * Format for display
   */
  format(): string {
    return `${this._value.toFixed(0)}%`
  }

  /**
   * Check equality
   */
  equals(other: TrustScore): boolean {
    return this._value === other._value
  }

  /**
   * Compare with another score
   */
  isGreaterThan(other: TrustScore): boolean {
    return this._value > other._value
  }

  /**
   * String representation
   */
  toString(): string {
    return this.format()
  }

  /**
   * JSON serialization
   */
  toJSON(): { value: number; confidenceLevel: string; factors: TrustFactor[] } {
    return {
      value: this._value,
      confidenceLevel: this.confidenceLevel,
      factors: this._factors,
    }
  }
}
