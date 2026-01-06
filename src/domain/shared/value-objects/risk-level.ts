/**
 * RiskLevel Value Object
 *
 * Represents the fraud/risk level associated with a verification.
 * Used to determine if manual review is required.
 */

import { Result } from '../types'
import { ValidationError } from '../errors'

/**
 * Risk level types
 */
export type RiskLevelType = 'low' | 'medium' | 'high' | 'critical'

const VALID_RISK_LEVELS: RiskLevelType[] = ['low', 'medium', 'high', 'critical']

/**
 * Risk configuration
 */
interface RiskConfig {
  severity: number
  name: string
  description: string
  requiresManualReview: boolean
  color: string
}

const RISK_CONFIGS: Record<RiskLevelType, RiskConfig> = {
  low: {
    severity: 1,
    name: 'Low Risk',
    description: 'No significant risk indicators detected',
    requiresManualReview: false,
    color: 'green',
  },
  medium: {
    severity: 2,
    name: 'Medium Risk',
    description: 'Some risk indicators present, monitoring recommended',
    requiresManualReview: false,
    color: 'yellow',
  },
  high: {
    severity: 3,
    name: 'High Risk',
    description: 'Significant risk indicators, review recommended',
    requiresManualReview: true,
    color: 'orange',
  },
  critical: {
    severity: 4,
    name: 'Critical Risk',
    description: 'Strong fraud indicators, immediate review required',
    requiresManualReview: true,
    color: 'red',
  },
} as const

export class RiskLevel {
  private readonly _type: RiskLevelType
  private readonly _config: RiskConfig

  private constructor(type: RiskLevelType) {
    this._type = type
    this._config = RISK_CONFIGS[type]
  }

  /**
   * Risk level type value
   */
  get value(): RiskLevelType {
    return this._type
  }

  /**
   * Numeric severity (1-4)
   */
  get severity(): number {
    return this._config.severity
  }

  /**
   * Display name
   */
  get name(): string {
    return this._config.name
  }

  /**
   * Description
   */
  get description(): string {
    return this._config.description
  }

  /**
   * UI color
   */
  get color(): string {
    return this._config.color
  }

  /**
   * Check if manual review is required
   */
  requiresManualReview(): boolean {
    return this._config.requiresManualReview
  }

  /**
   * Check if this is a safe risk level (low or medium)
   */
  isSafe(): boolean {
    return this._config.severity <= 2
  }

  /**
   * Check if this is a dangerous risk level (high or critical)
   */
  isDangerous(): boolean {
    return this._config.severity >= 3
  }

  /**
   * Check if severity is at least as high as another
   */
  isAtLeast(other: RiskLevel): boolean {
    return this._config.severity >= other._config.severity
  }

  /**
   * Check if severity is higher than another
   */
  isHigherThan(other: RiskLevel): boolean {
    return this._config.severity > other._config.severity
  }

  /**
   * Static risk level instances
   */
  static readonly LOW = new RiskLevel('low')
  static readonly MEDIUM = new RiskLevel('medium')
  static readonly HIGH = new RiskLevel('high')
  static readonly CRITICAL = new RiskLevel('critical')

  /**
   * Create with validation (returns Result)
   */
  static create(value: string): Result<RiskLevel, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Risk level is required', 'riskLevel'))
    }

    const normalized = value.toLowerCase().trim()
    if (!VALID_RISK_LEVELS.includes(normalized as RiskLevelType)) {
      return Result.fail(
        new ValidationError(
          `Invalid risk level: ${value}. Valid values: ${VALID_RISK_LEVELS.join(', ')}`,
          'riskLevel'
        )
      )
    }

    return Result.ok(RiskLevel.fromString(normalized))
  }

  /**
   * Create from string value
   */
  static fromString(value: string): RiskLevel {
    switch (value) {
      case 'low':
        return RiskLevel.LOW
      case 'medium':
        return RiskLevel.MEDIUM
      case 'high':
        return RiskLevel.HIGH
      case 'critical':
        return RiskLevel.CRITICAL
      default:
        throw new Error(`Invalid risk level: ${value}`)
    }
  }

  /**
   * Determine risk level from trust score
   */
  static fromTrustScore(score: number): RiskLevel {
    if (score >= 85) return RiskLevel.LOW
    if (score >= 70) return RiskLevel.MEDIUM
    if (score >= 50) return RiskLevel.HIGH
    return RiskLevel.CRITICAL
  }

  /**
   * Get all risk levels
   */
  static all(): RiskLevel[] {
    return [RiskLevel.LOW, RiskLevel.MEDIUM, RiskLevel.HIGH, RiskLevel.CRITICAL]
  }

  /**
   * Check equality
   */
  equals(other: RiskLevel): boolean {
    return this._type === other._type
  }

  /**
   * String representation
   */
  toString(): string {
    return this._type
  }

  /**
   * JSON serialization
   */
  toJSON(): RiskLevelType {
    return this._type
  }
}
