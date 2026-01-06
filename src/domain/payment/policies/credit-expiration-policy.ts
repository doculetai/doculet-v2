/**
 * Credit Expiration Policy
 *
 * Determines credit expiration rules based on credit source, user tier,
 * and various business conditions. Credits can have different expiration
 * behaviors based on how they were acquired.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Source of credits for expiration policy
 * (Extended type with more sources than base CreditSource in value-objects)
 */
export type ExpirationCreditSource =
  | 'purchase'           // Directly purchased credits
  | 'subscription'       // Credits from subscription plan
  | 'promotional'        // Promotional credits
  | 'referral'          // Credits from referral program
  | 'compensation'       // Credits given as compensation
  | 'bonus'             // Bonus credits (e.g., welcome bonus)
  | 'rollover'          // Credits rolled over from previous period

/**
 * User subscription tier for credit expiration
 */
export type CreditSubscriptionTier = 'free' | 'basic' | 'pro' | 'enterprise'

/**
 * Input context for credit expiration evaluation
 */
export interface CreditExpirationContext {
  /** Source of the credits */
  creditSource: ExpirationCreditSource
  /** Amount of credits */
  creditAmount: number
  /** Date credits were issued */
  issuedAt: Date
  /** User's subscription tier */
  userSubscriptionTier: CreditSubscriptionTier
  /** User's account age in days */
  accountAgeDays: number
  /** Whether user has active subscription */
  hasActiveSubscription: boolean
  /** Whether user has made at least one purchase */
  hasPurchaseHistory: boolean
  /** Current date (for testing) */
  currentDate?: Date
  /** Custom expiration date if set */
  customExpirationDate?: Date
  /** Whether this is a loyalty reward */
  isLoyaltyReward: boolean
  /** User's lifetime credit purchases */
  lifetimePurchasedCredits: number
}

/**
 * Result of credit expiration evaluation
 */
export interface CreditExpirationResult {
  /** Calculated expiration date */
  expirationDate: Date
  /** Days until expiration */
  daysUntilExpiration: number
  /** Whether credits have already expired */
  isExpired: boolean
  /** Whether expiration can be extended */
  canExtend: boolean
  /** Extension options if available */
  extensionOptions: CreditExtensionOption[]
  /** Human-readable explanation */
  reason: string
  /** Expiration policy applied */
  policyApplied: string
  /** Warning threshold date (when to notify user) */
  warningDate: Date
  /** Grace period end date */
  gracePeriodEnd?: Date
}

/**
 * Credit extension option
 */
export interface CreditExtensionOption {
  /** Extension type */
  type: 'subscription_upgrade' | 'purchase_more' | 'special_offer'
  /** Additional days granted */
  extensionDays: number
  /** Description of the option */
  description: string
  /** Cost if applicable */
  costNGN?: number
}

/**
 * Expiration rules by credit source
 */
const EXPIRATION_RULES: Record<ExpirationCreditSource, { baseDays: number; extendable: boolean }> = {
  purchase: { baseDays: 365, extendable: true },
  subscription: { baseDays: 30, extendable: false }, // Monthly cycle
  promotional: { baseDays: 90, extendable: false },
  referral: { baseDays: 180, extendable: true },
  compensation: { baseDays: 365, extendable: true },
  bonus: { baseDays: 60, extendable: false },
  rollover: { baseDays: 30, extendable: false },
}

/**
 * Subscription tier bonuses (additional days)
 */
const TIER_BONUSES: Record<CreditSubscriptionTier, number> = {
  free: 0,
  basic: 30,
  pro: 90,
  enterprise: 180,
}

/**
 * Warning threshold in days before expiration
 */
const WARNING_THRESHOLD_DAYS = 14

/**
 * Grace period in days after expiration
 */
const GRACE_PERIOD_DAYS = 7

/**
 * Policy for determining credit expiration rules
 */
export class CreditExpirationPolicy {
  /**
   * Evaluate credit expiration for given context
   */
  static evaluate(context: CreditExpirationContext): Result<CreditExpirationResult, ValidationError> {
    const currentDate = context.currentDate ?? new Date()

    // Get base expiration rules
    const baseRule = EXPIRATION_RULES[context.creditSource]
    let expirationDays = baseRule.baseDays

    // Apply custom expiration if set
    if (context.customExpirationDate) {
      const customDays = Math.floor(
        (context.customExpirationDate.getTime() - context.issuedAt.getTime()) / (1000 * 60 * 60 * 24)
      )
      expirationDays = customDays
    } else {
      // Apply subscription tier bonus
      const tierBonus = TIER_BONUSES[context.userSubscriptionTier] ?? 0
      expirationDays += tierBonus

      // Apply loyalty bonus for long-term customers
      if (context.isLoyaltyReward) {
        expirationDays += 30
      }

      // Apply purchase history bonus
      if (context.lifetimePurchasedCredits >= 100) {
        expirationDays += 30
      } else if (context.lifetimePurchasedCredits >= 50) {
        expirationDays += 15
      }

      // Enterprise tier gets unlimited (very long) expiration
      if (context.userSubscriptionTier === 'enterprise' && context.creditSource === 'purchase') {
        expirationDays = 730 // 2 years
      }
    }

    // Calculate dates
    const expirationDate = new Date(context.issuedAt)
    expirationDate.setDate(expirationDate.getDate() + expirationDays)

    const warningDate = new Date(expirationDate)
    warningDate.setDate(warningDate.getDate() - WARNING_THRESHOLD_DAYS)

    const gracePeriodEnd = new Date(expirationDate)
    gracePeriodEnd.setDate(gracePeriodEnd.getDate() + GRACE_PERIOD_DAYS)

    const daysUntilExpiration = Math.floor(
      (expirationDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24)
    )

    const isExpired = currentDate > expirationDate
    const isInGracePeriod = isExpired && currentDate <= gracePeriodEnd

    // Determine extension options
    const canExtend = baseRule.extendable && !isExpired
    const extensionOptions = canExtend
      ? this.generateExtensionOptions(context)
      : []

    // Generate policy explanation
    const policyApplied = this.determinePolicyApplied(context, expirationDays)
    const reason = this.generateReason(
      context,
      expirationDate,
      daysUntilExpiration,
      isExpired,
      isInGracePeriod
    )

    return Result.ok({
      expirationDate,
      daysUntilExpiration: Math.max(0, daysUntilExpiration),
      isExpired,
      canExtend,
      extensionOptions,
      reason,
      policyApplied,
      warningDate,
      gracePeriodEnd: isExpired ? gracePeriodEnd : undefined,
    })
  }

  /**
   * Calculate expiration date for a batch of credits
   */
  static calculateBatchExpiration(
    credits: Array<{
      source: ExpirationCreditSource
      amount: number
      issuedAt: Date
    }>,
    userContext: Omit<CreditExpirationContext, 'creditSource' | 'creditAmount' | 'issuedAt'>
  ): Result<Map<string, CreditExpirationResult>, ValidationError> {
    const results = new Map<string, CreditExpirationResult>()

    for (let i = 0; i < credits.length; i++) {
      const credit = credits[i]
      if (!credit) continue

      const result = this.evaluate({
        ...userContext,
        creditSource: credit.source,
        creditAmount: credit.amount,
        issuedAt: credit.issuedAt,
      })

      if (Result.isOk(result)) {
        results.set(`credit_${i}_${credit.source}`, result.value)
      }
    }

    return Result.ok(results)
  }

  /**
   * Check if credits are approaching expiration (for notifications)
   */
  static checkExpirationWarning(
    expirationDate: Date,
    currentDate?: Date
  ): { shouldWarn: boolean; daysRemaining: number; urgency: 'low' | 'medium' | 'high' | 'critical' } {
    const now = currentDate ?? new Date()
    const daysRemaining = Math.floor(
      (expirationDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    )

    let urgency: 'low' | 'medium' | 'high' | 'critical' = 'low'
    let shouldWarn = false

    if (daysRemaining <= 0) {
      urgency = 'critical'
      shouldWarn = true
    } else if (daysRemaining <= 3) {
      urgency = 'critical'
      shouldWarn = true
    } else if (daysRemaining <= 7) {
      urgency = 'high'
      shouldWarn = true
    } else if (daysRemaining <= WARNING_THRESHOLD_DAYS) {
      urgency = 'medium'
      shouldWarn = true
    } else if (daysRemaining <= 30) {
      urgency = 'low'
      shouldWarn = true
    }

    return { shouldWarn, daysRemaining: Math.max(0, daysRemaining), urgency }
  }

  /**
   * Generate extension options
   */
  private static generateExtensionOptions(context: CreditExpirationContext): CreditExtensionOption[] {
    const options: CreditExtensionOption[] = []

    // Option 1: Subscription upgrade
    if (context.userSubscriptionTier !== 'enterprise') {
      const nextTier = this.getNextTier(context.userSubscriptionTier)
      if (nextTier) {
        const currentBonus = TIER_BONUSES[context.userSubscriptionTier] ?? 0
        const nextBonus = TIER_BONUSES[nextTier] ?? 0
        const bonusDays = nextBonus - currentBonus
        options.push({
          type: 'subscription_upgrade',
          extensionDays: bonusDays,
          description: `Upgrade to ${nextTier} plan for ${bonusDays} extra days`,
          costNGN: this.getUpgradeCost(context.userSubscriptionTier, nextTier),
        })
      }
    }

    // Option 2: Purchase more credits
    options.push({
      type: 'purchase_more',
      extensionDays: 365,
      description: 'Purchase more credits to extend expiration by 1 year',
    })

    return options
  }

  /**
   * Get next subscription tier
   */
  private static getNextTier(currentTier: CreditSubscriptionTier): CreditSubscriptionTier | null {
    const tiers: CreditSubscriptionTier[] = ['free', 'basic', 'pro', 'enterprise']
    const currentIndex = tiers.indexOf(currentTier)
    return currentIndex < tiers.length - 1 ? tiers[currentIndex + 1] ?? null : null
  }

  /**
   * Get upgrade cost (placeholder - should come from pricing)
   */
  private static getUpgradeCost(from: CreditSubscriptionTier, to: CreditSubscriptionTier): number {
    const prices: Record<CreditSubscriptionTier, number> = {
      free: 0,
      basic: 5000,
      pro: 15000,
      enterprise: 50000,
    }
    const toPrice = prices[to] ?? 0
    const fromPrice = prices[from] ?? 0
    return toPrice - fromPrice
  }

  /**
   * Determine which policy was applied
   */
  private static determinePolicyApplied(context: CreditExpirationContext, _days: number): string {
    const parts: string[] = []

    const baseRule = EXPIRATION_RULES[context.creditSource]
    parts.push(`${context.creditSource} credits (${baseRule.baseDays} base days)`)

    const tierBonus = TIER_BONUSES[context.userSubscriptionTier] ?? 0
    if (tierBonus > 0) {
      parts.push(`+${tierBonus} ${context.userSubscriptionTier} tier bonus`)
    }

    if (context.isLoyaltyReward) {
      parts.push('+30 loyalty bonus')
    }

    return parts.join(', ')
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    context: CreditExpirationContext,
    expirationDate: Date,
    daysUntilExpiration: number,
    isExpired: boolean,
    isInGracePeriod: boolean
  ): string {
    if (isExpired && isInGracePeriod) {
      return `Credits expired on ${expirationDate.toLocaleDateString()}. Grace period active - use or restore within ${GRACE_PERIOD_DAYS} days.`
    }

    if (isExpired) {
      return `Credits expired on ${expirationDate.toLocaleDateString()}. Grace period has ended.`
    }

    if (daysUntilExpiration <= 7) {
      return `Credits expire in ${daysUntilExpiration} days (${expirationDate.toLocaleDateString()}). Use soon or consider extending.`
    }

    return `Credits expire on ${expirationDate.toLocaleDateString()} (${daysUntilExpiration} days from ${context.creditSource} credits).`
  }

  /**
   * Get expiration rules configuration
   */
  static getExpirationRules(): typeof EXPIRATION_RULES {
    return { ...EXPIRATION_RULES }
  }

  /**
   * Get tier bonuses configuration
   */
  static getTierBonuses(): typeof TIER_BONUSES {
    return { ...TIER_BONUSES }
  }
}
