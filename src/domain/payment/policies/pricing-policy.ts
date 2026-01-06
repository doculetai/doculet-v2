/**
 * Pricing Policy
 *
 * Determines pricing based on user tier, volume, promotions, and various
 * business conditions. This policy encapsulates all pricing rules for
 * verification credits and subscriptions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { VerificationTierType } from '@/domain/shared/value-objects/verification-tier'

/**
 * User subscription tier
 */
export type SubscriptionTier = 'free' | 'basic' | 'pro' | 'enterprise'

/**
 * Credit package type for pricing evaluation
 * (Local type - used within pricing policy context)
 */
export type PricingCreditPackage = 'starter' | 'standard' | 'professional' | 'bulk' | 'enterprise'

/**
 * Input context for pricing evaluation
 */
export interface PricingContext {
  /** User's subscription tier */
  userSubscriptionTier: SubscriptionTier
  /** Number of credits being purchased */
  creditQuantity: number
  /** Verification tier for single verification pricing */
  verificationTier?: VerificationTierType
  /** User's lifetime credit purchases */
  lifetimePurchasedCredits: number
  /** Active promo code */
  promoCode?: string
  /** Whether user is a first-time buyer */
  isFirstPurchase: boolean
  /** Current date (for testing/time-limited offers) */
  currentDate?: Date
  /** User's organization type (for B2B pricing) */
  organizationType?: 'individual' | 'startup' | 'sme' | 'enterprise'
  /** Annual commitment (for discounts) */
  isAnnualCommitment: boolean
  /** Referral code used */
  referralCode?: string
}

/**
 * Result of pricing evaluation
 */
export interface PricingResult {
  /** Base price per credit in kobo */
  basePricePerCreditKobo: number
  /** Final price per credit in kobo (after discounts) */
  finalPricePerCreditKobo: number
  /** Total price in kobo */
  totalPriceKobo: number
  /** Total savings in kobo */
  savingsKobo: number
  /** Discount percentage applied */
  discountPercent: number
  /** Discounts applied */
  appliedDiscounts: PricingDiscount[]
  /** Human-readable explanation */
  reason: string
  /** Suggested upsell if applicable */
  upsellSuggestion?: UpsellSuggestion
  /** Price breakdown */
  breakdown: PriceBreakdown
  /** Whether custom enterprise pricing applies */
  isCustomPricing: boolean
}

/**
 * Discount applied to pricing
 */
export interface PricingDiscount {
  type: 'volume' | 'subscription' | 'promo' | 'first_purchase' | 'loyalty' | 'annual' | 'referral'
  name: string
  percent: number
  amountKobo: number
  description: string
}

/**
 * Upsell suggestion
 */
export interface UpsellSuggestion {
  type: 'package' | 'subscription' | 'volume'
  description: string
  potentialSavingsKobo: number
  recommendedAction: string
}

/**
 * Price breakdown
 */
export interface PriceBreakdown {
  subtotalKobo: number
  discountsKobo: number
  taxKobo: number
  totalKobo: number
  creditsReceived: number
  bonusCredits: number
}

/**
 * Base price per credit in kobo (per verification tier)
 */
const BASE_PRICES_KOBO: Record<VerificationTierType, number> = {
  ai_only: 50000,      // 500 NGN
  bank_confirmed: 150000, // 1,500 NGN
  full: 250000,        // 2,500 NGN
}

/**
 * Credit price per credit (when buying credits)
 */
const CREDIT_BASE_PRICE_KOBO = 100000 // 1,000 NGN per credit

/**
 * Volume discount tiers
 */
const VOLUME_DISCOUNTS = [
  { minCredits: 100, discount: 0.20, name: 'Bulk 100+' },
  { minCredits: 50, discount: 0.15, name: 'Volume 50+' },
  { minCredits: 25, discount: 0.10, name: 'Volume 25+' },
  { minCredits: 10, discount: 0.05, name: 'Volume 10+' },
] as const

/**
 * Subscription tier discounts
 */
const SUBSCRIPTION_DISCOUNTS: Record<SubscriptionTier, number> = {
  free: 0,
  basic: 0.05,
  pro: 0.10,
  enterprise: 0.20,
}

/**
 * Loyalty discounts based on lifetime purchases
 */
const LOYALTY_TIERS = [
  { minCredits: 500, discount: 0.10, name: 'Platinum' },
  { minCredits: 200, discount: 0.07, name: 'Gold' },
  { minCredits: 50, discount: 0.05, name: 'Silver' },
] as const

/**
 * Valid promo codes (in production, this would be from database)
 */
const PROMO_CODES: Record<string, { discount: number; maxUses?: number; expiresAt?: Date }> = {
  WELCOME20: { discount: 0.20 },
  LAUNCH15: { discount: 0.15 },
  STUDENT10: { discount: 0.10 },
}

/**
 * Policy for determining pricing
 */
export class PricingPolicy {
  /**
   * Evaluate pricing for given context
   */
  static evaluate(context: PricingContext): Result<PricingResult, ValidationError> {
    const appliedDiscounts: PricingDiscount[] = []
    const basePricePerCreditKobo = CREDIT_BASE_PRICE_KOBO
    const subtotalKobo = basePricePerCreditKobo * context.creditQuantity

    // Apply volume discount
    const volumeDiscount = this.calculateVolumeDiscount(context.creditQuantity, subtotalKobo)
    if (volumeDiscount) {
      appliedDiscounts.push(volumeDiscount)
    }

    // Apply subscription discount
    const subscriptionDiscount = this.calculateSubscriptionDiscount(
      context.userSubscriptionTier,
      subtotalKobo
    )
    if (subscriptionDiscount) {
      appliedDiscounts.push(subscriptionDiscount)
    }

    // Apply loyalty discount
    const loyaltyDiscount = this.calculateLoyaltyDiscount(
      context.lifetimePurchasedCredits,
      subtotalKobo
    )
    if (loyaltyDiscount) {
      appliedDiscounts.push(loyaltyDiscount)
    }

    // Apply first purchase discount
    if (context.isFirstPurchase) {
      const firstPurchaseDiscount = this.calculateFirstPurchaseDiscount(subtotalKobo)
      appliedDiscounts.push(firstPurchaseDiscount)
    }

    // Apply promo code discount
    if (context.promoCode) {
      const promoDiscount = this.calculatePromoDiscount(context.promoCode, subtotalKobo)
      if (promoDiscount) {
        appliedDiscounts.push(promoDiscount)
      }
    }

    // Apply annual commitment discount
    if (context.isAnnualCommitment) {
      const annualDiscount = this.calculateAnnualDiscount(subtotalKobo)
      appliedDiscounts.push(annualDiscount)
    }

    // Apply referral discount
    if (context.referralCode) {
      const referralDiscount = this.calculateReferralDiscount(subtotalKobo)
      appliedDiscounts.push(referralDiscount)
    }

    // Calculate total discount (cap at 40%)
    const totalDiscountPercent = Math.min(
      0.40,
      appliedDiscounts.reduce((sum, d) => sum + d.percent, 0)
    )
    const totalDiscountKobo = Math.floor(subtotalKobo * totalDiscountPercent)

    // Recalculate individual discount amounts based on capped total
    const scaleFactor = totalDiscountPercent > 0
      ? totalDiscountPercent / appliedDiscounts.reduce((sum, d) => sum + d.percent, 0)
      : 1

    for (const discount of appliedDiscounts) {
      discount.amountKobo = Math.floor(discount.amountKobo * scaleFactor)
    }

    const totalPriceKobo = subtotalKobo - totalDiscountKobo
    const finalPricePerCreditKobo = Math.floor(totalPriceKobo / context.creditQuantity)

    // Calculate bonus credits
    const bonusCredits = this.calculateBonusCredits(context)

    // Generate upsell suggestion
    const upsellSuggestion = this.generateUpsellSuggestion(context, totalPriceKobo)

    // Check for custom enterprise pricing
    const isCustomPricing = context.userSubscriptionTier === 'enterprise' &&
      context.organizationType === 'enterprise'

    const breakdown: PriceBreakdown = {
      subtotalKobo,
      discountsKobo: totalDiscountKobo,
      taxKobo: 0, // Tax handled separately if needed
      totalKobo: totalPriceKobo,
      creditsReceived: context.creditQuantity,
      bonusCredits,
    }

    const reason = this.generateReason(appliedDiscounts, totalDiscountPercent, bonusCredits)

    return Result.ok({
      basePricePerCreditKobo,
      finalPricePerCreditKobo,
      totalPriceKobo,
      savingsKobo: totalDiscountKobo,
      discountPercent: Math.round(totalDiscountPercent * 100),
      appliedDiscounts,
      reason,
      upsellSuggestion,
      breakdown,
      isCustomPricing,
    })
  }

  /**
   * Calculate price for a single verification
   */
  static calculateVerificationPrice(
    tier: VerificationTierType,
    userTier: SubscriptionTier
  ): Result<{ priceKobo: number; creditsRequired: number }, ValidationError> {
    const basePrice = BASE_PRICES_KOBO[tier]
    const discount = SUBSCRIPTION_DISCOUNTS[userTier]
    const priceKobo = Math.floor(basePrice * (1 - discount))

    // Credits required (1 credit = 1000 kobo = 10 NGN)
    const creditsRequired = Math.ceil(priceKobo / 100000)

    return Result.ok({
      priceKobo,
      creditsRequired,
    })
  }

  /**
   * Calculate volume discount
   */
  private static calculateVolumeDiscount(
    quantity: number,
    subtotalKobo: number
  ): PricingDiscount | null {
    for (const tier of VOLUME_DISCOUNTS) {
      if (quantity >= tier.minCredits) {
        return {
          type: 'volume',
          name: tier.name,
          percent: tier.discount,
          amountKobo: Math.floor(subtotalKobo * tier.discount),
          description: `${Math.round(tier.discount * 100)}% off for ${tier.minCredits}+ credits`,
        }
      }
    }
    return null
  }

  /**
   * Calculate subscription discount
   */
  private static calculateSubscriptionDiscount(
    tier: SubscriptionTier,
    subtotalKobo: number
  ): PricingDiscount | null {
    const discount = SUBSCRIPTION_DISCOUNTS[tier]
    if (discount > 0) {
      return {
        type: 'subscription',
        name: `${tier.charAt(0).toUpperCase() + tier.slice(1)} Plan`,
        percent: discount,
        amountKobo: Math.floor(subtotalKobo * discount),
        description: `${Math.round(discount * 100)}% off for ${tier} subscribers`,
      }
    }
    return null
  }

  /**
   * Calculate loyalty discount
   */
  private static calculateLoyaltyDiscount(
    lifetimeCredits: number,
    subtotalKobo: number
  ): PricingDiscount | null {
    for (const tier of LOYALTY_TIERS) {
      if (lifetimeCredits >= tier.minCredits) {
        return {
          type: 'loyalty',
          name: `${tier.name} Member`,
          percent: tier.discount,
          amountKobo: Math.floor(subtotalKobo * tier.discount),
          description: `${Math.round(tier.discount * 100)}% loyalty discount`,
        }
      }
    }
    return null
  }

  /**
   * Calculate first purchase discount
   */
  private static calculateFirstPurchaseDiscount(subtotalKobo: number): PricingDiscount {
    const discount = 0.10
    return {
      type: 'first_purchase',
      name: 'First Purchase',
      percent: discount,
      amountKobo: Math.floor(subtotalKobo * discount),
      description: '10% off your first purchase',
    }
  }

  /**
   * Calculate promo code discount
   */
  private static calculatePromoDiscount(
    code: string,
    subtotalKobo: number
  ): PricingDiscount | null {
    const promo = PROMO_CODES[code.toUpperCase()]
    if (promo) {
      return {
        type: 'promo',
        name: code.toUpperCase(),
        percent: promo.discount,
        amountKobo: Math.floor(subtotalKobo * promo.discount),
        description: `Promo code ${code.toUpperCase()} applied`,
      }
    }
    return null
  }

  /**
   * Calculate annual commitment discount
   */
  private static calculateAnnualDiscount(subtotalKobo: number): PricingDiscount {
    const discount = 0.15
    return {
      type: 'annual',
      name: 'Annual Commitment',
      percent: discount,
      amountKobo: Math.floor(subtotalKobo * discount),
      description: '15% off for annual commitment',
    }
  }

  /**
   * Calculate referral discount
   */
  private static calculateReferralDiscount(subtotalKobo: number): PricingDiscount {
    const discount = 0.05
    return {
      type: 'referral',
      name: 'Referral',
      percent: discount,
      amountKobo: Math.floor(subtotalKobo * discount),
      description: '5% referral discount',
    }
  }

  /**
   * Calculate bonus credits
   */
  private static calculateBonusCredits(context: PricingContext): number {
    let bonus = 0

    // Volume bonus
    if (context.creditQuantity >= 100) {
      bonus += 10
    } else if (context.creditQuantity >= 50) {
      bonus += 5
    }

    // First purchase bonus
    if (context.isFirstPurchase) {
      bonus += 2
    }

    return bonus
  }

  /**
   * Generate upsell suggestion
   */
  private static generateUpsellSuggestion(
    context: PricingContext,
    currentTotalKobo: number
  ): UpsellSuggestion | undefined {
    // Suggest volume upgrade
    const nextVolumeTier = VOLUME_DISCOUNTS.find(
      t => t.minCredits > context.creditQuantity
    )

    if (nextVolumeTier && context.creditQuantity >= nextVolumeTier.minCredits * 0.7) {
      const additionalCredits = nextVolumeTier.minCredits - context.creditQuantity
      const additionalCost = additionalCredits * CREDIT_BASE_PRICE_KOBO
      const newTotal = (currentTotalKobo + additionalCost) * (1 - nextVolumeTier.discount)
      const potentialSavings = (currentTotalKobo + additionalCost) - newTotal

      return {
        type: 'volume',
        description: `Add ${additionalCredits} more credits to unlock ${Math.round(nextVolumeTier.discount * 100)}% discount`,
        potentialSavingsKobo: Math.floor(potentialSavings),
        recommendedAction: `Upgrade to ${nextVolumeTier.minCredits} credits`,
      }
    }

    // Suggest subscription upgrade
    if (context.userSubscriptionTier === 'free' && context.creditQuantity >= 10) {
      return {
        type: 'subscription',
        description: 'Upgrade to Basic plan for 5% off all purchases',
        potentialSavingsKobo: Math.floor(currentTotalKobo * 0.05),
        recommendedAction: 'Subscribe to Basic plan',
      }
    }

    return undefined
  }

  /**
   * Generate human-readable reason
   */
  private static generateReason(
    discounts: PricingDiscount[],
    totalDiscountPercent: number,
    bonusCredits: number
  ): string {
    if (discounts.length === 0) {
      return 'Standard pricing applied.'
    }

    const discountNames = discounts.map(d => d.name).join(', ')
    let reason = `${Math.round(totalDiscountPercent * 100)}% total discount (${discountNames})`

    if (bonusCredits > 0) {
      reason += ` + ${bonusCredits} bonus credits`
    }

    return reason + '.'
  }

  /**
   * Get base prices
   */
  static getBasePrices(): typeof BASE_PRICES_KOBO {
    return { ...BASE_PRICES_KOBO }
  }

  /**
   * Get volume discount tiers
   */
  static getVolumeDiscounts(): typeof VOLUME_DISCOUNTS {
    return [...VOLUME_DISCOUNTS]
  }

  /**
   * Validate promo code
   */
  static validatePromoCode(code: string): { valid: boolean; discount?: number; message: string } {
    const promo = PROMO_CODES[code.toUpperCase()]
    if (!promo) {
      return { valid: false, message: 'Invalid promo code' }
    }
    return {
      valid: true,
      discount: promo.discount,
      message: `${Math.round(promo.discount * 100)}% discount will be applied`,
    }
  }
}
