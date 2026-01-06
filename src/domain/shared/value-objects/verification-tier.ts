/**
 * VerificationTier Value Object
 *
 * Represents the level of verification applied to a document.
 * Higher tiers provide more confidence but require more verification steps.
 */

import { Result } from '../types'
import { ValidationError } from '../errors'

/**
 * Verification tier types
 */
export type VerificationTierType = 'ai_only' | 'bank_confirmed' | 'full'

const VALID_TIERS: VerificationTierType[] = ['ai_only', 'bank_confirmed', 'full']

/**
 * Tier configuration
 */
interface TierConfig {
  level: number
  name: string
  description: string
  requiresBank: boolean
  requiresIdentity: boolean
  creditsCost: number
}

const TIER_CONFIGS: Record<VerificationTierType, TierConfig> = {
  ai_only: {
    level: 1,
    name: 'AI Analysis',
    description: 'AI-powered document analysis only',
    requiresBank: false,
    requiresIdentity: false,
    creditsCost: 1,
  },
  bank_confirmed: {
    level: 2,
    name: 'Bank Confirmed',
    description: 'AI analysis + bank statement verification via Mono',
    requiresBank: true,
    requiresIdentity: false,
    creditsCost: 3,
  },
  full: {
    level: 3,
    name: 'Full Verification',
    description: 'AI + bank + identity verification (BVN/NIN)',
    requiresBank: true,
    requiresIdentity: true,
    creditsCost: 5,
  },
} as const

export class VerificationTier {
  private readonly _type: VerificationTierType
  private readonly _config: TierConfig

  private constructor(type: VerificationTierType) {
    this._type = type
    this._config = TIER_CONFIGS[type]
  }

  /**
   * Tier type value
   */
  get value(): VerificationTierType {
    return this._type
  }

  /**
   * Numeric level (1-3)
   */
  get level(): number {
    return this._config.level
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
   * Credit cost for this tier
   */
  get creditsCost(): number {
    return this._config.creditsCost
  }

  /**
   * Check if bank verification is required
   */
  requiresBankVerification(): boolean {
    return this._config.requiresBank
  }

  /**
   * Check if identity verification is required
   */
  requiresIdentityVerification(): boolean {
    return this._config.requiresIdentity
  }

  /**
   * Check if this tier is at least as high as another
   */
  isAtLeast(other: VerificationTier): boolean {
    return this._config.level >= other._config.level
  }

  /**
   * Check if this tier is higher than another
   */
  isHigherThan(other: VerificationTier): boolean {
    return this._config.level > other._config.level
  }

  /**
   * Static tier instances
   */
  static readonly AI_ONLY = new VerificationTier('ai_only')
  static readonly BANK_CONFIRMED = new VerificationTier('bank_confirmed')
  static readonly FULL = new VerificationTier('full')

  /**
   * Create with validation (returns Result)
   */
  static create(value: string): Result<VerificationTier, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Verification tier is required', 'tier'))
    }

    const normalized = value.toLowerCase().trim()
    if (!VALID_TIERS.includes(normalized as VerificationTierType)) {
      return Result.fail(
        new ValidationError(
          `Invalid verification tier: ${value}. Valid values: ${VALID_TIERS.join(', ')}`,
          'tier'
        )
      )
    }

    return Result.ok(VerificationTier.fromString(normalized))
  }

  /**
   * Create from string value
   */
  static fromString(value: string): VerificationTier {
    switch (value) {
      case 'ai_only':
        return VerificationTier.AI_ONLY
      case 'bank_confirmed':
        return VerificationTier.BANK_CONFIRMED
      case 'full':
        return VerificationTier.FULL
      default:
        throw new Error(`Invalid verification tier: ${value}`)
    }
  }

  /**
   * Get all available tiers
   */
  static all(): VerificationTier[] {
    return [
      VerificationTier.AI_ONLY,
      VerificationTier.BANK_CONFIRMED,
      VerificationTier.FULL,
    ]
  }

  /**
   * Check equality
   */
  equals(other: VerificationTier): boolean {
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
  toJSON(): VerificationTierType {
    return this._type
  }
}
