/**
 * RiskScore Value Object
 *
 * Represents a fraud risk score from 0-100.
 * Higher scores indicate higher risk of fraudulent activity.
 *
 * Categories:
 * - Low: 0-25 (minimal risk)
 * - Medium: 26-50 (some risk indicators)
 * - High: 51-75 (significant risk)
 * - Critical: 76-100 (extreme risk, likely fraudulent)
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Risk score category types
 */
export type RiskCategory = 'low' | 'medium' | 'high' | 'critical'

/**
 * Risk score thresholds
 */
export const RISK_THRESHOLDS = {
  LOW_MAX: 25,
  MEDIUM_MAX: 50,
  HIGH_MAX: 75,
  CRITICAL_MAX: 100,
} as const

/**
 * Category configuration
 */
interface CategoryConfig {
  name: string
  description: string
  color: string
  requiresReview: boolean
  requiresBlocking: boolean
}

const CATEGORY_CONFIGS: Record<RiskCategory, CategoryConfig> = {
  low: {
    name: 'Low Risk',
    description: 'Minimal risk indicators detected',
    color: 'green',
    requiresReview: false,
    requiresBlocking: false,
  },
  medium: {
    name: 'Medium Risk',
    description: 'Some risk indicators present',
    color: 'yellow',
    requiresReview: false,
    requiresBlocking: false,
  },
  high: {
    name: 'High Risk',
    description: 'Significant risk indicators detected',
    color: 'orange',
    requiresReview: true,
    requiresBlocking: false,
  },
  critical: {
    name: 'Critical Risk',
    description: 'Extreme risk, likely fraudulent activity',
    color: 'red',
    requiresReview: true,
    requiresBlocking: true,
  },
} as const

export class RiskScore {
  private readonly _value: number
  private readonly _category: RiskCategory

  private constructor(value: number) {
    this._value = Math.round(value * 100) / 100 // Round to 2 decimal places
    this._category = this.calculateCategory(value)
  }

  /**
   * Get the numeric score (0-100)
   */
  get value(): number {
    return this._value
  }

  /**
   * Get the risk category
   */
  get category(): RiskCategory {
    return this._category
  }

  /**
   * Get the category configuration
   */
  get categoryConfig(): CategoryConfig {
    return CATEGORY_CONFIGS[this._category]
  }

  /**
   * Get display name for the category
   */
  get categoryName(): string {
    return CATEGORY_CONFIGS[this._category].name
  }

  /**
   * Get description for the category
   */
  get categoryDescription(): string {
    return CATEGORY_CONFIGS[this._category].description
  }

  /**
   * Get UI color for the category
   */
  get color(): string {
    return CATEGORY_CONFIGS[this._category].color
  }

  private calculateCategory(value: number): RiskCategory {
    if (value <= RISK_THRESHOLDS.LOW_MAX) return 'low'
    if (value <= RISK_THRESHOLDS.MEDIUM_MAX) return 'medium'
    if (value <= RISK_THRESHOLDS.HIGH_MAX) return 'high'
    return 'critical'
  }

  /**
   * Check if risk is low (0-25)
   */
  isLow(): boolean {
    return this._category === 'low'
  }

  /**
   * Check if risk is medium (26-50)
   */
  isMedium(): boolean {
    return this._category === 'medium'
  }

  /**
   * Check if risk is high (51-75)
   */
  isHigh(): boolean {
    return this._category === 'high'
  }

  /**
   * Check if risk is critical (76-100)
   */
  isCritical(): boolean {
    return this._category === 'critical'
  }

  /**
   * Check if this score requires manual review
   */
  requiresReview(): boolean {
    return CATEGORY_CONFIGS[this._category].requiresReview
  }

  /**
   * Check if this score requires blocking the action
   */
  requiresBlocking(): boolean {
    return CATEGORY_CONFIGS[this._category].requiresBlocking
  }

  /**
   * Check if risk is acceptable (low or medium)
   */
  isAcceptable(): boolean {
    return this.isLow() || this.isMedium()
  }

  /**
   * Check if risk is concerning (high or critical)
   */
  isConcerning(): boolean {
    return this.isHigh() || this.isCritical()
  }

  /**
   * Check if this score is greater than another
   */
  isGreaterThan(other: RiskScore): boolean {
    return this._value > other._value
  }

  /**
   * Check if this score is greater than or equal to another
   */
  isGreaterThanOrEqual(other: RiskScore): boolean {
    return this._value >= other._value
  }

  /**
   * Check if this score is less than another
   */
  isLessThan(other: RiskScore): boolean {
    return this._value < other._value
  }

  /**
   * Create a RiskScore with validation
   */
  static create(value: number): Result<RiskScore, ValidationError> {
    if (!Number.isFinite(value)) {
      return Result.fail(new ValidationError('Risk score must be a valid number', 'riskScore'))
    }

    if (value < 0 || value > 100) {
      return Result.fail(
        new ValidationError('Risk score must be between 0 and 100', 'riskScore')
      )
    }

    return Result.ok(new RiskScore(value))
  }

  /**
   * Create from trusted source (database)
   */
  static fromNumber(value: number): RiskScore {
    const clamped = Math.max(0, Math.min(100, value))
    return new RiskScore(clamped)
  }

  /**
   * Create a low risk score (default: 10)
   */
  static low(value: number = 10): RiskScore {
    return new RiskScore(Math.min(value, RISK_THRESHOLDS.LOW_MAX))
  }

  /**
   * Create a medium risk score (default: 40)
   */
  static medium(value: number = 40): RiskScore {
    return new RiskScore(Math.max(RISK_THRESHOLDS.LOW_MAX + 1, Math.min(value, RISK_THRESHOLDS.MEDIUM_MAX)))
  }

  /**
   * Create a high risk score (default: 65)
   */
  static high(value: number = 65): RiskScore {
    return new RiskScore(Math.max(RISK_THRESHOLDS.MEDIUM_MAX + 1, Math.min(value, RISK_THRESHOLDS.HIGH_MAX)))
  }

  /**
   * Create a critical risk score (default: 90)
   */
  static critical(value: number = 90): RiskScore {
    return new RiskScore(Math.max(RISK_THRESHOLDS.HIGH_MAX + 1, Math.min(value, RISK_THRESHOLDS.CRITICAL_MAX)))
  }

  /**
   * Create zero risk score
   */
  static zero(): RiskScore {
    return new RiskScore(0)
  }

  /**
   * Create maximum risk score
   */
  static maximum(): RiskScore {
    return new RiskScore(100)
  }

  /**
   * Combine multiple risk scores with weights
   */
  static combine(scores: Array<{ score: RiskScore; weight: number }>): RiskScore {
    if (scores.length === 0) {
      return RiskScore.zero()
    }

    const totalWeight = scores.reduce((sum, s) => sum + s.weight, 0)
    if (totalWeight === 0) {
      return RiskScore.zero()
    }

    const weightedSum = scores.reduce((sum, s) => sum + s.score.value * s.weight, 0)
    return new RiskScore(weightedSum / totalWeight)
  }

  /**
   * Check equality
   */
  equals(other: RiskScore): boolean {
    return this._value === other._value
  }

  /**
   * Format for display
   */
  format(): string {
    return `${this._value.toFixed(0)} (${this.categoryName})`
  }

  /**
   * String representation
   */
  toString(): string {
    return this._value.toFixed(0)
  }

  /**
   * JSON serialization
   */
  toJSON(): {
    value: number
    category: RiskCategory
    categoryName: string
    color: string
    requiresReview: boolean
    requiresBlocking: boolean
  } {
    return {
      value: this._value,
      category: this._category,
      categoryName: this.categoryName,
      color: this.color,
      requiresReview: this.requiresReview(),
      requiresBlocking: this.requiresBlocking(),
    }
  }
}
