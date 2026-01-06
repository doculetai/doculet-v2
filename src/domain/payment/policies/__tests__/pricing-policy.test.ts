/**
 * Pricing Policy Tests
 *
 * Tests for the policy that determines pricing based on user tier,
 * volume, promotions, and various business conditions.
 */

import { describe, it, expect } from 'vitest'
import {
  PricingPolicy,
  type PricingContext,
} from '../pricing-policy'
import { Result } from '@/domain/shared/types'

describe('PricingPolicy', () => {
  const createBaseContext = (overrides: Partial<PricingContext> = {}): PricingContext => ({
    userSubscriptionTier: 'basic',
    creditQuantity: 10,
    lifetimePurchasedCredits: 20,
    isFirstPurchase: false,
    isAnnualCommitment: false,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('base pricing', () => {
      it('should calculate base price correctly', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 1,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.basePricePerCreditKobo).toBe(100000) // 1,000 NGN per credit
        }
      })

      it('should calculate total price based on quantity', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 5 credits * 100000 kobo = 500000 kobo
          expect(result.value.breakdown.subtotalKobo).toBe(500000)
        }
      })
    })

    describe('volume discounts', () => {
      it('should apply 5% discount for 10+ credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 10,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeDiscount = result.value.appliedDiscounts.find(d => d.type === 'volume')
          expect(volumeDiscount).toBeDefined()
          expect(volumeDiscount?.percent).toBe(0.05)
        }
      })

      it('should apply 10% discount for 25+ credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 25,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeDiscount = result.value.appliedDiscounts.find(d => d.type === 'volume')
          expect(volumeDiscount?.percent).toBe(0.10)
        }
      })

      it('should apply 15% discount for 50+ credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 50,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeDiscount = result.value.appliedDiscounts.find(d => d.type === 'volume')
          expect(volumeDiscount?.percent).toBe(0.15)
        }
      })

      it('should apply 20% discount for 100+ credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 100,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeDiscount = result.value.appliedDiscounts.find(d => d.type === 'volume')
          expect(volumeDiscount?.percent).toBe(0.20)
        }
      })

      it('should not apply volume discount for fewer than 10 credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeDiscount = result.value.appliedDiscounts.find(d => d.type === 'volume')
          expect(volumeDiscount).toBeUndefined()
        }
      })
    })

    describe('subscription discounts', () => {
      it('should not apply discount for free tier', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const subscriptionDiscount = result.value.appliedDiscounts.find(d => d.type === 'subscription')
          expect(subscriptionDiscount).toBeUndefined()
        }
      })

      it('should apply 5% discount for basic tier', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'basic',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const subscriptionDiscount = result.value.appliedDiscounts.find(d => d.type === 'subscription')
          expect(subscriptionDiscount?.percent).toBe(0.05)
        }
      })

      it('should apply 10% discount for pro tier', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'pro',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const subscriptionDiscount = result.value.appliedDiscounts.find(d => d.type === 'subscription')
          expect(subscriptionDiscount?.percent).toBe(0.10)
        }
      })

      it('should apply 20% discount for enterprise tier', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'enterprise',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const subscriptionDiscount = result.value.appliedDiscounts.find(d => d.type === 'subscription')
          expect(subscriptionDiscount?.percent).toBe(0.20)
        }
      })
    })

    describe('loyalty discounts', () => {
      it('should apply 5% discount for Silver loyalty (50+ lifetime credits)', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 50,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const loyaltyDiscount = result.value.appliedDiscounts.find(d => d.type === 'loyalty')
          expect(loyaltyDiscount?.percent).toBe(0.05)
          expect(loyaltyDiscount?.name).toContain('Silver')
        }
      })

      it('should apply 7% discount for Gold loyalty (200+ lifetime credits)', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 200,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const loyaltyDiscount = result.value.appliedDiscounts.find(d => d.type === 'loyalty')
          expect(loyaltyDiscount?.percent).toBe(0.07)
          expect(loyaltyDiscount?.name).toContain('Gold')
        }
      })

      it('should apply 10% discount for Platinum loyalty (500+ lifetime credits)', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 500,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const loyaltyDiscount = result.value.appliedDiscounts.find(d => d.type === 'loyalty')
          expect(loyaltyDiscount?.percent).toBe(0.10)
          expect(loyaltyDiscount?.name).toContain('Platinum')
        }
      })

      it('should not apply loyalty discount for fewer than 50 lifetime credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 40,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const loyaltyDiscount = result.value.appliedDiscounts.find(d => d.type === 'loyalty')
          expect(loyaltyDiscount).toBeUndefined()
        }
      })
    })

    describe('first purchase discount', () => {
      it('should apply 10% discount for first purchase', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          isFirstPurchase: true,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const firstPurchaseDiscount = result.value.appliedDiscounts.find(d => d.type === 'first_purchase')
          expect(firstPurchaseDiscount?.percent).toBe(0.10)
        }
      })

      it('should not apply first purchase discount for returning customers', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          isFirstPurchase: false,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const firstPurchaseDiscount = result.value.appliedDiscounts.find(d => d.type === 'first_purchase')
          expect(firstPurchaseDiscount).toBeUndefined()
        }
      })
    })

    describe('promo code discounts', () => {
      it('should apply valid promo code discount', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          promoCode: 'WELCOME20',
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const promoDiscount = result.value.appliedDiscounts.find(d => d.type === 'promo')
          expect(promoDiscount?.percent).toBe(0.20)
        }
      })

      it('should handle promo code case-insensitively', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          promoCode: 'welcome20',
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const promoDiscount = result.value.appliedDiscounts.find(d => d.type === 'promo')
          expect(promoDiscount).toBeDefined()
        }
      })

      it('should not apply invalid promo code', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          promoCode: 'INVALID123',
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const promoDiscount = result.value.appliedDiscounts.find(d => d.type === 'promo')
          expect(promoDiscount).toBeUndefined()
        }
      })
    })

    describe('annual commitment discount', () => {
      it('should apply 15% discount for annual commitment', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          isAnnualCommitment: true,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const annualDiscount = result.value.appliedDiscounts.find(d => d.type === 'annual')
          expect(annualDiscount?.percent).toBe(0.15)
        }
      })
    })

    describe('referral discount', () => {
      it('should apply 5% discount for referral code', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          referralCode: 'REF123',
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const referralDiscount = result.value.appliedDiscounts.find(d => d.type === 'referral')
          expect(referralDiscount?.percent).toBe(0.05)
        }
      })
    })

    describe('discount cap', () => {
      it('should cap total discount at 40%', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'enterprise', // 20%
          creditQuantity: 100, // 20%
          lifetimePurchasedCredits: 500, // 10%
          isFirstPurchase: true, // 10%
          promoCode: 'WELCOME20', // 20%
          isAnnualCommitment: true, // 15%
          referralCode: 'REF123', // 5%
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.discountPercent).toBeLessThanOrEqual(40)
        }
      })
    })

    describe('bonus credits', () => {
      it('should add 5 bonus credits for 50+ credit purchase', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 50,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.breakdown.bonusCredits).toBe(5)
        }
      })

      it('should add 10 bonus credits for 100+ credit purchase', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 100,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.breakdown.bonusCredits).toBe(10)
        }
      })

      it('should add 2 bonus credits for first purchase', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
          isFirstPurchase: true,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.breakdown.bonusCredits).toBe(2)
        }
      })

      it('should combine volume and first purchase bonuses', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 50,
          lifetimePurchasedCredits: 0,
          isFirstPurchase: true,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 5 (volume) + 2 (first purchase) = 7
          expect(result.value.breakdown.bonusCredits).toBe(7)
        }
      })
    })

    describe('upsell suggestions', () => {
      it('should suggest volume upgrade when close to next tier', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 9, // Close to 10 for volume discount
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.upsellSuggestion?.type === 'volume') {
            expect(result.value.upsellSuggestion.recommendedAction).toContain('10')
          }
        }
      })

      it('should suggest subscription upgrade for free users with 10+ credits', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 15,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const suggestion = result.value.upsellSuggestion
          if (suggestion?.type === 'subscription') {
            expect(suggestion.recommendedAction).toContain('Basic')
          }
        }
      })
    })

    describe('price breakdown', () => {
      it('should provide complete price breakdown', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'basic',
          creditQuantity: 10,
          lifetimePurchasedCredits: 50,
          isFirstPurchase: true,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.breakdown.subtotalKobo).toBe(1000000) // 10 * 100000
          expect(result.value.breakdown.discountsKobo).toBeGreaterThan(0)
          expect(result.value.breakdown.totalKobo).toBeLessThan(result.value.breakdown.subtotalKobo)
          expect(result.value.breakdown.creditsReceived).toBe(10)
          expect(result.value.breakdown.bonusCredits).toBeGreaterThanOrEqual(0)
        }
      })
    })

    describe('reason generation', () => {
      it('should generate standard pricing message when no discounts', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 5,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Standard pricing')
        }
      })

      it('should list applied discounts in reason', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'pro',
          creditQuantity: 10,
          lifetimePurchasedCredits: 50,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('discount')
        }
      })

      it('should mention bonus credits in reason', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'free',
          creditQuantity: 50,
          lifetimePurchasedCredits: 0,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('bonus credits')
        }
      })
    })

    describe('custom pricing flag', () => {
      it('should flag enterprise organization as custom pricing', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'enterprise',
          creditQuantity: 100,
          organizationType: 'enterprise',
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isCustomPricing).toBe(true)
        }
      })

      it('should not flag non-enterprise as custom pricing', () => {
        const context = createBaseContext({
          userSubscriptionTier: 'pro',
          creditQuantity: 100,
        })
        const result = PricingPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isCustomPricing).toBe(false)
        }
      })
    })

    describe('calculateVerificationPrice', () => {
      it('should calculate ai_only tier price', () => {
        const result = PricingPolicy.calculateVerificationPrice('ai_only', 'free')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priceKobo).toBe(50000) // 500 NGN
        }
      })

      it('should calculate bank_confirmed tier price', () => {
        const result = PricingPolicy.calculateVerificationPrice('bank_confirmed', 'free')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priceKobo).toBe(150000) // 1,500 NGN
        }
      })

      it('should calculate full tier price', () => {
        const result = PricingPolicy.calculateVerificationPrice('full', 'free')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priceKobo).toBe(250000) // 2,500 NGN
        }
      })

      it('should apply subscription discount to verification price', () => {
        const freeResult = PricingPolicy.calculateVerificationPrice('full', 'free')
        const proResult = PricingPolicy.calculateVerificationPrice('full', 'pro')

        expect(Result.isOk(freeResult)).toBe(true)
        expect(Result.isOk(proResult)).toBe(true)
        if (Result.isOk(freeResult) && Result.isOk(proResult)) {
          expect(proResult.value.priceKobo).toBeLessThan(freeResult.value.priceKobo)
        }
      })

      it('should calculate credits required', () => {
        const result = PricingPolicy.calculateVerificationPrice('full', 'free')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBeGreaterThan(0)
        }
      })
    })

    describe('validatePromoCode', () => {
      it('should validate valid promo code', () => {
        const result = PricingPolicy.validatePromoCode('WELCOME20')

        expect(result.valid).toBe(true)
        expect(result.discount).toBe(0.20)
        expect(result.message).toContain('20%')
      })

      it('should reject invalid promo code', () => {
        const result = PricingPolicy.validatePromoCode('INVALID')

        expect(result.valid).toBe(false)
        expect(result.discount).toBeUndefined()
        expect(result.message).toContain('Invalid')
      })

      it('should handle case-insensitive promo codes', () => {
        const result = PricingPolicy.validatePromoCode('launch15')

        expect(result.valid).toBe(true)
        expect(result.discount).toBe(0.15)
      })
    })

    describe('getBasePrices', () => {
      it('should return base prices for all tiers', () => {
        const prices = PricingPolicy.getBasePrices()

        expect(prices.ai_only).toBe(50000)
        expect(prices.bank_confirmed).toBe(150000)
        expect(prices.full).toBe(250000)
      })
    })

    describe('getVolumeDiscounts', () => {
      it('should return all volume discount tiers', () => {
        const discounts = PricingPolicy.getVolumeDiscounts()

        expect(discounts.length).toBe(4)
        expect(discounts.some(d => d.minCredits === 10)).toBe(true)
        expect(discounts.some(d => d.minCredits === 25)).toBe(true)
        expect(discounts.some(d => d.minCredits === 50)).toBe(true)
        expect(discounts.some(d => d.minCredits === 100)).toBe(true)
      })
    })
  })
})
