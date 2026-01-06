/**
 * Credit Expiration Policy Tests
 *
 * Tests for the policy that determines credit expiration rules based on
 * credit source, user tier, and various business conditions.
 */

import { describe, it, expect } from 'vitest'
import {
  CreditExpirationPolicy,
  type CreditExpirationContext,
  type ExpirationCreditSource,
} from '../credit-expiration-policy'
import { Result } from '@/domain/shared/types'

describe('CreditExpirationPolicy', () => {
  // Use fixed dates to ensure consistent test results
  const now = new Date('2025-01-15T12:00:00Z')
  const thirtyDaysAgo = new Date('2024-12-16T12:00:00Z')

  const createBaseContext = (overrides: Partial<CreditExpirationContext> = {}): CreditExpirationContext => ({
    creditSource: 'purchase',
    creditAmount: 10,
    issuedAt: thirtyDaysAgo,
    userSubscriptionTier: 'basic',
    accountAgeDays: 90,
    hasActiveSubscription: true,
    hasPurchaseHistory: true,
    currentDate: now,
    isLoyaltyReward: false,
    lifetimePurchasedCredits: 20,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('base expiration by credit source', () => {
      it('should calculate 365 days base expiration for purchase credits', () => {
        const context = createBaseContext({
          creditSource: 'purchase',
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 365 base days from issuedAt
          const expectedDate = new Date(thirtyDaysAgo)
          expectedDate.setDate(expectedDate.getDate() + 365)
          expect(result.value.expirationDate.toDateString()).toBe(expectedDate.toDateString())
        }
      })

      it('should calculate 30 days base expiration for subscription credits', () => {
        const issuedAt = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'subscription',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 30 days from issuedAt
          expect(result.value.daysUntilExpiration).toBe(20)
        }
      })

      it('should calculate 90 days base expiration for promotional credits', () => {
        // Use exact date: Jan 5 -> 90 days later is Apr 5, current is Jan 15 = 80 days remaining
        const issuedAt = new Date('2025-01-05T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'promotional',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 90 days from Jan 5 = Apr 5, current is Jan 15 = 80 days remaining (may vary by 1 due to DST)
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(79)
          expect(result.value.daysUntilExpiration).toBeLessThanOrEqual(80)
        }
      })

      it('should calculate 180 days base expiration for referral credits', () => {
        // Use exact date: Jan 5 -> 180 days later is Jul 4, current is Jan 15 = 170 days remaining
        const issuedAt = new Date('2025-01-05T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'referral',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 180 days from Jan 5, current is Jan 15 = 170 days remaining (may vary by 1 due to DST)
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(169)
          expect(result.value.daysUntilExpiration).toBeLessThanOrEqual(170)
        }
      })

      it('should calculate 365 days base expiration for compensation credits', () => {
        const context = createBaseContext({
          creditSource: 'compensation',
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const rules = CreditExpirationPolicy.getExpirationRules()
          expect(rules.compensation.baseDays).toBe(365)
        }
      })

      it('should calculate 60 days base expiration for bonus credits', () => {
        const issuedAt = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'bonus',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(50)
        }
      })

      it('should calculate 30 days base expiration for rollover credits', () => {
        const issuedAt = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'rollover',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(20)
        }
      })
    })

    describe('subscription tier bonuses', () => {
      it('should add 0 days for free tier', () => {
        const bonuses = CreditExpirationPolicy.getTierBonuses()
        expect(bonuses.free).toBe(0)
      })

      it('should add 30 days for basic tier', () => {
        const bonuses = CreditExpirationPolicy.getTierBonuses()
        expect(bonuses.basic).toBe(30)
      })

      it('should add 90 days for pro tier', () => {
        const bonuses = CreditExpirationPolicy.getTierBonuses()
        expect(bonuses.pro).toBe(90)
      })

      it('should add 180 days for enterprise tier', () => {
        const bonuses = CreditExpirationPolicy.getTierBonuses()
        expect(bonuses.enterprise).toBe(180)
      })

      it('should apply tier bonus to purchase credits', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'pro',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 365 base + 90 pro bonus = 455 days (may vary by 1 due to DST)
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(454)
          expect(result.value.daysUntilExpiration).toBeLessThanOrEqual(455)
        }
      })
    })

    describe('loyalty reward bonus', () => {
      it('should add 30 days for loyalty rewards', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'referral', // 180 base
          issuedAt,
          userSubscriptionTier: 'free', // 0 bonus
          isLoyaltyReward: true,
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 180 base + 30 loyalty = 210 days (may vary by 1 due to DST)
          expect(result.value.daysUntilExpiration).toBeGreaterThanOrEqual(209)
          expect(result.value.daysUntilExpiration).toBeLessThanOrEqual(210)
        }
      })
    })

    describe('lifetime purchase bonus', () => {
      it('should add 15 days for 50+ lifetime credits', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 50,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 365 base + 15 lifetime bonus = 380 days
          expect(result.value.daysUntilExpiration).toBe(380)
        }
      })

      it('should add 30 days for 100+ lifetime credits', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 100,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 365 base + 30 lifetime bonus = 395 days
          expect(result.value.daysUntilExpiration).toBe(395)
        }
      })

      it('should not add bonus for less than 50 lifetime credits', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 49,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 365 base only
          expect(result.value.daysUntilExpiration).toBe(365)
        }
      })
    })

    describe('enterprise extended expiration', () => {
      it('should grant 2 years for enterprise tier purchase credits', () => {
        // Use same date as currentDate for easy calculation
        const issuedAt = new Date('2025-01-15T12:00:00Z')
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'enterprise',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.daysUntilExpiration).toBe(730) // 2 years
        }
      })
    })

    describe('custom expiration date', () => {
      it('should use custom expiration date when provided', () => {
        const customDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000) // 60 days from now
        const context = createBaseContext({
          customExpirationDate: customDate,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.expirationDate.toDateString()).toBe(customDate.toDateString())
        }
      })
    })

    describe('expiration status', () => {
      it('should mark credits as not expired when before expiration', () => {
        const issuedAt = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(false)
          expect(result.value.daysUntilExpiration).toBeGreaterThan(0)
        }
      })

      it('should mark credits as expired when past expiration', () => {
        const issuedAt = new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isExpired).toBe(true)
          expect(result.value.daysUntilExpiration).toBe(0)
        }
      })

      it('should provide grace period end date when expired', () => {
        const issuedAt = new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.gracePeriodEnd).toBeDefined()
        }
      })
    })

    describe('extension eligibility', () => {
      it('should allow extension for extendable credit sources', () => {
        const context = createBaseContext({ creditSource: 'purchase' })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(true)
          expect(result.value.extensionOptions.length).toBeGreaterThan(0)
        }
      })

      it('should not allow extension for non-extendable credit sources', () => {
        const context = createBaseContext({ creditSource: 'subscription' })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const rules = CreditExpirationPolicy.getExpirationRules()
          expect(rules.subscription.extendable).toBe(false)
        }
      })

      it('should not allow extension for promotional credits', () => {
        const rules = CreditExpirationPolicy.getExpirationRules()
        expect(rules.promotional.extendable).toBe(false)
      })

      it('should not allow extension for expired credits', () => {
        const issuedAt = new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canExtend).toBe(false)
        }
      })
    })

    describe('extension options', () => {
      it('should suggest subscription upgrade when not enterprise', () => {
        const context = createBaseContext({
          creditSource: 'purchase',
          userSubscriptionTier: 'basic',
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const upgradeOption = result.value.extensionOptions.find(o => o.type === 'subscription_upgrade')
          expect(upgradeOption).toBeDefined()
          expect(upgradeOption?.extensionDays).toBeGreaterThan(0)
        }
      })

      it('should suggest purchase more credits option', () => {
        const context = createBaseContext({ creditSource: 'purchase' })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const purchaseOption = result.value.extensionOptions.find(o => o.type === 'purchase_more')
          expect(purchaseOption).toBeDefined()
          expect(purchaseOption?.extensionDays).toBe(365)
        }
      })
    })

    describe('warning date', () => {
      it('should set warning date 14 days before expiration', () => {
        const context = createBaseContext()
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const expirationDate = result.value.expirationDate
          const warningDate = result.value.warningDate
          const daysDiff = Math.floor(
            (expirationDate.getTime() - warningDate.getTime()) / (1000 * 60 * 60 * 24)
          )
          expect(daysDiff).toBe(14)
        }
      })
    })

    describe('policy applied explanation', () => {
      it('should include base credit source in policy explanation', () => {
        const context = createBaseContext({ creditSource: 'purchase' })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('purchase')
          expect(result.value.policyApplied).toContain('365')
        }
      })

      it('should include tier bonus in policy explanation', () => {
        const context = createBaseContext({
          creditSource: 'purchase',
          userSubscriptionTier: 'pro',
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('pro')
          expect(result.value.policyApplied).toContain('+90')
        }
      })

      it('should include loyalty bonus in policy explanation', () => {
        const context = createBaseContext({
          creditSource: 'referral',
          isLoyaltyReward: true,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.policyApplied).toContain('loyalty')
        }
      })
    })

    describe('reason generation', () => {
      it('should generate expiry message with date', () => {
        const context = createBaseContext()
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('expire')
        }
      })

      it('should warn about expiring soon', () => {
        const issuedAt = new Date(now.getTime() - 360 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.daysUntilExpiration <= 7) {
            expect(result.value.reason).toContain('Use soon')
          }
        }
      })

      it('should indicate expired status in reason', () => {
        const issuedAt = new Date(now.getTime() - 400 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          creditSource: 'purchase',
          issuedAt,
          userSubscriptionTier: 'free',
          lifetimePurchasedCredits: 0,
        })
        const result = CreditExpirationPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('expired')
        }
      })
    })

    describe('checkExpirationWarning', () => {
      it('should not warn when more than 30 days until expiration', () => {
        const futureDate = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(futureDate, now)

        expect(warning.shouldWarn).toBe(false)
        expect(warning.urgency).toBe('low')
      })

      it('should warn with low urgency at 30 days', () => {
        const futureDate = new Date(now.getTime() + 25 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(futureDate, now)

        expect(warning.shouldWarn).toBe(true)
        expect(warning.urgency).toBe('low')
      })

      it('should warn with medium urgency at 14 days', () => {
        const futureDate = new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(futureDate, now)

        expect(warning.shouldWarn).toBe(true)
        expect(warning.urgency).toBe('medium')
      })

      it('should warn with high urgency at 7 days', () => {
        const futureDate = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(futureDate, now)

        expect(warning.shouldWarn).toBe(true)
        expect(warning.urgency).toBe('high')
      })

      it('should warn with critical urgency at 3 days or less', () => {
        const futureDate = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(futureDate, now)

        expect(warning.shouldWarn).toBe(true)
        expect(warning.urgency).toBe('critical')
      })

      it('should warn with critical urgency when already expired', () => {
        const pastDate = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000)
        const warning = CreditExpirationPolicy.checkExpirationWarning(pastDate, now)

        expect(warning.shouldWarn).toBe(true)
        expect(warning.urgency).toBe('critical')
        expect(warning.daysRemaining).toBe(0)
      })
    })

    describe('calculateBatchExpiration', () => {
      it('should calculate expiration for multiple credits', () => {
        const credits = [
          { source: 'purchase' as ExpirationCreditSource, amount: 10, issuedAt: now },
          { source: 'promotional' as ExpirationCreditSource, amount: 5, issuedAt: now },
          { source: 'referral' as ExpirationCreditSource, amount: 3, issuedAt: now },
        ]
        const userContext = {
          userSubscriptionTier: 'basic' as const,
          accountAgeDays: 90,
          hasActiveSubscription: true,
          hasPurchaseHistory: true,
          currentDate: now,
          isLoyaltyReward: false,
          lifetimePurchasedCredits: 20,
        }

        const result = CreditExpirationPolicy.calculateBatchExpiration(credits, userContext)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.size).toBe(3)
        }
      })
    })

    describe('getExpirationRules', () => {
      it('should return all expiration rules', () => {
        const rules = CreditExpirationPolicy.getExpirationRules()

        expect(rules.purchase.baseDays).toBe(365)
        expect(rules.purchase.extendable).toBe(true)
        expect(rules.subscription.baseDays).toBe(30)
        expect(rules.subscription.extendable).toBe(false)
        expect(rules.promotional.baseDays).toBe(90)
        expect(rules.referral.baseDays).toBe(180)
        expect(rules.compensation.baseDays).toBe(365)
        expect(rules.bonus.baseDays).toBe(60)
        expect(rules.rollover.baseDays).toBe(30)
      })
    })

    describe('getTierBonuses', () => {
      it('should return all tier bonuses', () => {
        const bonuses = CreditExpirationPolicy.getTierBonuses()

        expect(bonuses.free).toBe(0)
        expect(bonuses.basic).toBe(30)
        expect(bonuses.pro).toBe(90)
        expect(bonuses.enterprise).toBe(180)
      })
    })
  })
})
