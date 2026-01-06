/**
 * ThreatLevel Value Object
 *
 * Represents the current threat level for security assessment.
 * Used to determine what actions should be taken in response to detected risks.
 *
 * Levels:
 * - None: No threat detected
 * - Suspicious: Activity warrants monitoring
 * - Elevated: Increased risk, may require additional verification
 * - Critical: Immediate action required, block activity
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Threat level types
 */
export type ThreatLevelType = 'none' | 'suspicious' | 'elevated' | 'critical'

const VALID_THREAT_LEVELS: ThreatLevelType[] = ['none', 'suspicious', 'elevated', 'critical']

/**
 * Threat level configuration
 */
interface ThreatConfig {
  severity: number
  name: string
  description: string
  requiresAction: boolean
  requiresBlocking: boolean
  color: string
  icon: string
}

const THREAT_CONFIGS: Record<ThreatLevelType, ThreatConfig> = {
  none: {
    severity: 0,
    name: 'No Threat',
    description: 'No threat indicators detected',
    requiresAction: false,
    requiresBlocking: false,
    color: 'green',
    icon: 'check-circle',
  },
  suspicious: {
    severity: 1,
    name: 'Suspicious',
    description: 'Activity warrants monitoring',
    requiresAction: false,
    requiresBlocking: false,
    color: 'yellow',
    icon: 'alert-circle',
  },
  elevated: {
    severity: 2,
    name: 'Elevated',
    description: 'Increased risk detected, additional verification recommended',
    requiresAction: true,
    requiresBlocking: false,
    color: 'orange',
    icon: 'alert-triangle',
  },
  critical: {
    severity: 3,
    name: 'Critical',
    description: 'Immediate action required, activity should be blocked',
    requiresAction: true,
    requiresBlocking: true,
    color: 'red',
    icon: 'x-circle',
  },
} as const

export class ThreatLevel {
  private readonly _type: ThreatLevelType
  private readonly _config: ThreatConfig

  private constructor(type: ThreatLevelType) {
    this._type = type
    this._config = THREAT_CONFIGS[type]
  }

  /**
   * Get the threat level type value
   */
  get value(): ThreatLevelType {
    return this._type
  }

  /**
   * Get the numeric severity (0-3)
   */
  get severity(): number {
    return this._config.severity
  }

  /**
   * Get the display name
   */
  get name(): string {
    return this._config.name
  }

  /**
   * Get the description
   */
  get description(): string {
    return this._config.description
  }

  /**
   * Get the UI color
   */
  get color(): string {
    return this._config.color
  }

  /**
   * Get the icon name
   */
  get icon(): string {
    return this._config.icon
  }

  /**
   * Check if this threat level requires action
   */
  requiresAction(): boolean {
    return this._config.requiresAction
  }

  /**
   * Check if this threat level requires blocking
   */
  requiresBlocking(): boolean {
    return this._config.requiresBlocking
  }

  /**
   * Check if this level is none
   */
  isNone(): boolean {
    return this._type === 'none'
  }

  /**
   * Check if this level is suspicious
   */
  isSuspicious(): boolean {
    return this._type === 'suspicious'
  }

  /**
   * Check if this level is elevated
   */
  isElevated(): boolean {
    return this._type === 'elevated'
  }

  /**
   * Check if this level is critical
   */
  isCritical(): boolean {
    return this._type === 'critical'
  }

  /**
   * Check if this threat level is above another
   */
  isAbove(other: ThreatLevel): boolean {
    return this._config.severity > other._config.severity
  }

  /**
   * Check if this threat level is at or above another
   */
  isAtOrAbove(other: ThreatLevel): boolean {
    return this._config.severity >= other._config.severity
  }

  /**
   * Check if this threat level is below another
   */
  isBelow(other: ThreatLevel): boolean {
    return this._config.severity < other._config.severity
  }

  /**
   * Check if the threat is concerning (elevated or critical)
   */
  isConcerning(): boolean {
    return this.isElevated() || this.isCritical()
  }

  /**
   * Check if the threat is safe (none or suspicious)
   */
  isSafe(): boolean {
    return this.isNone() || this.isSuspicious()
  }

  /**
   * Static threat level instances
   */
  static readonly NONE = new ThreatLevel('none')
  static readonly SUSPICIOUS = new ThreatLevel('suspicious')
  static readonly ELEVATED = new ThreatLevel('elevated')
  static readonly CRITICAL = new ThreatLevel('critical')

  /**
   * Create with validation
   */
  static create(value: string): Result<ThreatLevel, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Threat level is required', 'threatLevel'))
    }

    const normalized = value.toLowerCase().trim() as ThreatLevelType

    if (!VALID_THREAT_LEVELS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid threat level: ${value}. Valid values: ${VALID_THREAT_LEVELS.join(', ')}`,
          'threatLevel'
        )
      )
    }

    return Result.ok(ThreatLevel.fromString(normalized))
  }

  /**
   * Create from string value (throws on invalid)
   */
  static fromString(value: string): ThreatLevel {
    switch (value.toLowerCase()) {
      case 'none':
        return ThreatLevel.NONE
      case 'suspicious':
        return ThreatLevel.SUSPICIOUS
      case 'elevated':
        return ThreatLevel.ELEVATED
      case 'critical':
        return ThreatLevel.CRITICAL
      default:
        throw new Error(`Invalid threat level: ${value}`)
    }
  }

  /**
   * Create from a risk score value
   */
  static fromRiskScore(score: number): ThreatLevel {
    if (score <= 25) return ThreatLevel.NONE
    if (score <= 50) return ThreatLevel.SUSPICIOUS
    if (score <= 75) return ThreatLevel.ELEVATED
    return ThreatLevel.CRITICAL
  }

  /**
   * Get the maximum threat level from an array
   */
  static max(...levels: ThreatLevel[]): ThreatLevel {
    if (levels.length === 0) return ThreatLevel.NONE

    return levels.reduce((max, current) => (current.isAbove(max) ? current : max), ThreatLevel.NONE)
  }

  /**
   * Get all threat levels
   */
  static all(): ThreatLevel[] {
    return [ThreatLevel.NONE, ThreatLevel.SUSPICIOUS, ThreatLevel.ELEVATED, ThreatLevel.CRITICAL]
  }

  /**
   * Check equality
   */
  equals(other: ThreatLevel): boolean {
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
  toJSON(): {
    value: ThreatLevelType
    severity: number
    name: string
    color: string
    requiresAction: boolean
    requiresBlocking: boolean
  } {
    return {
      value: this._type,
      severity: this._config.severity,
      name: this._config.name,
      color: this._config.color,
      requiresAction: this._config.requiresAction,
      requiresBlocking: this._config.requiresBlocking,
    }
  }
}
