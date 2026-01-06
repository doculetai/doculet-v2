/**
 * VerificationConfidence Value Object
 *
 * Represents the overall confidence level of a verification process.
 * Calculated from multiple contributing factors with weighted scores.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Confidence level thresholds
 */
const CONFIDENCE_THRESHOLDS = {
  HIGH: 80,
  MEDIUM: 50,
} as const

/**
 * Confidence level labels
 */
export type ConfidenceLabel = 'high' | 'medium' | 'low'

/**
 * A factor contributing to the overall confidence score
 */
export interface ConfidenceFactor {
  name: string
  weight: number
  score: number
}

interface VerificationConfidenceProps {
  value: number
  factors: ConfidenceFactor[]
}

interface VerificationConfidenceJSON {
  value: number
  factors: ConfidenceFactor[]
  label: ConfidenceLabel
}

export class VerificationConfidence {
  private readonly _value: number
  private readonly _factors: ConfidenceFactor[]

  private constructor(props: VerificationConfidenceProps) {
    this._value = Math.round(props.value * 100) / 100
    this._factors = [...props.factors]
  }

  /**
   * Get the confidence value (0-100)
   */
  get value(): number {
    return this._value
  }

  /**
   * Get the contributing factors
   */
  get factors(): ReadonlyArray<ConfidenceFactor> {
    return [...this._factors]
  }

  /**
   * Check if confidence is high (>80)
   */
  isHigh(): boolean {
    return this._value > CONFIDENCE_THRESHOLDS.HIGH
  }

  /**
   * Check if confidence is medium (50-80)
   */
  isMedium(): boolean {
    return (
      this._value >= CONFIDENCE_THRESHOLDS.MEDIUM &&
      this._value <= CONFIDENCE_THRESHOLDS.HIGH
    )
  }

  /**
   * Check if confidence is low (<50)
   */
  isLow(): boolean {
    return this._value < CONFIDENCE_THRESHOLDS.MEDIUM
  }

  /**
   * Get the confidence level as a label
   */
  getLabel(): ConfidenceLabel {
    if (this.isHigh()) return 'high'
    if (this.isMedium()) return 'medium'
    return 'low'
  }

  /**
   * Check if confidence meets a minimum threshold
   */
  meetsMinimum(minimum: number): boolean {
    return this._value >= minimum
  }

  /**
   * Get a factor by name
   */
  getFactor(name: string): ConfidenceFactor | undefined {
    return this._factors.find((f) => f.name === name)
  }

  /**
   * Create a VerificationConfidence with a direct value
   */
  static create(
    value: number,
    factors: ConfidenceFactor[] = []
  ): Result<VerificationConfidence, ValidationError> {
    if (!Number.isFinite(value)) {
      return Result.fail(
        new ValidationError('Confidence value must be a valid number', 'value')
      )
    }

    if (value < 0 || value > 100) {
      return Result.fail(
        new ValidationError('Confidence value must be between 0 and 100', 'value')
      )
    }

    // Validate factors
    for (const factor of factors) {
      if (!factor.name || factor.name.trim() === '') {
        return Result.fail(
          new ValidationError('Factor name is required', 'factors')
        )
      }
      if (factor.weight < 0) {
        return Result.fail(
          new ValidationError('Factor weight cannot be negative', 'factors')
        )
      }
      if (factor.score < 0 || factor.score > 100) {
        return Result.fail(
          new ValidationError('Factor score must be between 0 and 100', 'factors')
        )
      }
    }

    return Result.ok(new VerificationConfidence({ value, factors }))
  }

  /**
   * Calculate confidence from weighted factors
   */
  static calculate(factors: ConfidenceFactor[]): VerificationConfidence {
    if (factors.length === 0) {
      return new VerificationConfidence({ value: 0, factors: [] })
    }

    const totalWeight = factors.reduce((sum, f) => sum + f.weight, 0)

    if (totalWeight === 0) {
      return new VerificationConfidence({ value: 0, factors })
    }

    const weightedScore = factors.reduce(
      (sum, f) => sum + f.score * f.weight,
      0
    )

    const finalScore = weightedScore / totalWeight

    return new VerificationConfidence({
      value: Math.min(100, Math.max(0, finalScore)),
      factors,
    })
  }

  /**
   * Reconstitute from JSON
   */
  static fromJSON(json: { value: number; factors: ConfidenceFactor[] }): VerificationConfidence {
    return new VerificationConfidence({
      value: json.value,
      factors: json.factors,
    })
  }

  /**
   * Create a zero confidence score
   */
  static zero(): VerificationConfidence {
    return new VerificationConfidence({ value: 0, factors: [] })
  }

  /**
   * Create a perfect confidence score
   */
  static perfect(): VerificationConfidence {
    return new VerificationConfidence({ value: 100, factors: [] })
  }

  /**
   * Check equality with another VerificationConfidence
   */
  equals(other: VerificationConfidence): boolean {
    if (this._value !== other._value) {
      return false
    }
    if (this._factors.length !== other._factors.length) {
      return false
    }
    for (let i = 0; i < this._factors.length; i++) {
      const a = this._factors[i]
      const b = other._factors[i]
      if (!a || !b) return false
      if (a.name !== b.name || a.weight !== b.weight || a.score !== b.score) {
        return false
      }
    }
    return true
  }

  /**
   * String representation
   */
  toString(): string {
    return `${this._value.toFixed(0)}% (${this.getLabel()})`
  }

  /**
   * JSON serialization
   */
  toJSON(): VerificationConfidenceJSON {
    return {
      value: this._value,
      factors: this._factors,
      label: this.getLabel(),
    }
  }
}
