/**
 * Credit Usage Policy Tests
 *
 * Tests for the policy that determines credit consumption rules.
 */

import { describe, it, expect } from 'vitest'
import {
  CreditUsagePolicy,
  type CreditUsageContext,
  type CreditBalance,
} from '../credit-usage-policy'
import { Result } from '@/domain/shared/types'

describe('CreditUsagePolicy', () => {
  const createBaseBalance = (overrides: Partial<CreditBalance> = {}): CreditBalance => {
    return {
      regularCredits: 50,
      bonusCredits: 10,
      expiringCredits: 0,
      ...overrides,
    }
  }

  const createBaseContext = (overrides: Partial<CreditUsageContext> = {}): CreditUsageContext => {
    return {
      creditBalance: createBaseBalance(),
      operationType: 'verification_ai_only',
      userTier: 'basic',
      quantity: 1,
      hasUnlimitedPlan: false,
      monthlyUsageCount: 0,
      isPriority: false,
      ...overrides,
    }
  }

  describe('evaluate', () => {
    describe('unlimited plan scenarios', () => {
      it('should return zero credits for unlimited plan users', () => {
        const context = createBaseContext({ hasUnlimitedPlan: true })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBe(0)
          expect(result.value.canProceed).toBe(true)
          expect(result.value.discountPercent).toBe(100)
          expect(result.value.reason).toContain('Unlimited plan')
        }
      })
    })

    describe('basic credit calculation', () => {
      it('should calculate credits for ai_only verification', () => {
        const context = createBaseContext({
          operationType: 'verification_ai_only',
          userTier: 'free',
          monthlyUsageCount: 5, // Beyond free allowance
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.baseCredits).toBe(1)
          expect(result.value.canProceed).toBe(true)
        }
      })

      it('should calculate credits for bank_confirmed verification', () => {
        const context = createBaseContext({
          operationType: 'verification_bank_confirmed',
          userTier: 'free',
          monthlyUsageCount: 5,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.baseCredits).toBe(3)
        }
      })

      it('should calculate credits for full verification', () => {
        const context = createBaseContext({
          operationType: 'verification_full',
          userTier: 'free',
          monthlyUsageCount: 5,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.baseCredits).toBe(5)
        }
      })

      it('should calculate credits for multiple operations', () => {
        const context = createBaseContext({
          operationType: 'verification_ai_only',
          quantity: 5,
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.baseCredits).toBe(5)
        }
      })
    })

    describe('free allowance', () => {
      it('should use free allowance first', () => {
        const context = createBaseContext({
          operationType: 'verification_ai_only',
          userTier: 'basic',
          monthlyUsageCount: 0, // 5 free for basic
          quantity: 3,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 3 operations, all covered by free allowance
          expect(result.value.creditsRequired).toBe(0)
          expect(result.value.canProceed).toBe(true)
        }
      })

      it('should charge for operations beyond free allowance', () => {
        const context = createBaseContext({
          operationType: 'verification_ai_only',
          userTier: 'basic',
          monthlyUsageCount: 4, // 1 free remaining
          quantity: 3,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 3 operations, 1 free, 2 charged at 0.95 each (5% basic discount)
          expect(result.value.creditsRequired).toBeGreaterThan(0)
        }
      })

      it('should have unlimited free shares for pro tier', () => {
        const context = createBaseContext({
          operationType: 'document_share',
          userTier: 'pro',
          monthlyUsageCount: 100,
          quantity: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBe(0)
        }
      })
    })

    describe('tier discounts', () => {
      it('should apply no discount for free tier', () => {
        const context = createBaseContext({
          userTier: 'free',
          monthlyUsageCount: 10, // Beyond free allowance
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBe(1)
        }
      })

      it('should apply 5% discount for basic tier', () => {
        const context = createBaseContext({
          userTier: 'basic',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBe(1) // Rounded to 0.5
        }
      })

      it('should apply 10% discount for pro tier', () => {
        const context = createBaseContext({
          userTier: 'pro',
          operationType: 'verification_full',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBeLessThan(5)
        }
      })

      it('should apply 20% discount for enterprise tier', () => {
        const context = createBaseContext({
          userTier: 'enterprise',
          operationType: 'verification_full',
          monthlyUsageCount: 100,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRequired).toBe(4)
        }
      })
    })

    describe('priority surcharge', () => {
      it('should apply priority surcharge', () => {
        const context = createBaseContext({
          isPriority: true,
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.prioritySurcharge).toBeGreaterThan(0)
          expect(result.value.creditsRequired).toBeGreaterThan(1)
        }
      })

      it('should not apply priority surcharge for free operations', () => {
        const context = createBaseContext({
          isPriority: true,
          userTier: 'basic',
          monthlyUsageCount: 0,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.prioritySurcharge).toBe(0)
        }
      })
    })

    describe('credit deduction', () => {
      it('should use bonus credits first', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 50,
            bonusCredits: 10,
          }),
          operationType: 'verification_bank_confirmed',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.bonusCreditsToUse).toBeGreaterThan(0)
          expect(result.value.regularCreditsToDeduct).toBe(0)
        }
      })

      it('should use regular credits when bonus exhausted', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 50,
            bonusCredits: 1,
          }),
          operationType: 'verification_full',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.bonusCreditsToUse).toBe(1)
          expect(result.value.regularCreditsToDeduct).toBeGreaterThan(0)
        }
      })
    })

    describe('insufficient credits', () => {
      it('should deny when insufficient credits', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 1,
            bonusCredits: 0,
          }),
          operationType: 'verification_full',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canProceed).toBe(false)
          expect(result.value.reason).toContain('Insufficient')
        }
      })

      it('should allow when exactly enough credits', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 5,
            bonusCredits: 0,
          }),
          operationType: 'verification_full',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canProceed).toBe(true)
        }
      })
    })

    describe('warnings', () => {
      it('should warn on low balance', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 6,
            bonusCredits: 0,
          }),
          operationType: 'verification_full',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings.some((w) => w.includes('Low credit'))).toBe(true)
        }
      })

      it('should warn on expiring credits', () => {
        const expirationDate = new Date()
        expirationDate.setDate(expirationDate.getDate() + 5)

        const context = createBaseContext({
          creditBalance: createBaseBalance({
            expiringCredits: 20,
            expirationDate,
          }),
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings.some((w) => w.includes('expiring'))).toBe(true)
        }
      })
    })

    describe('credits remaining', () => {
      it('should calculate remaining credits correctly', () => {
        const context = createBaseContext({
          creditBalance: createBaseBalance({
            regularCredits: 50,
            bonusCredits: 10,
          }),
          operationType: 'verification_bank_confirmed',
          userTier: 'free',
          monthlyUsageCount: 10,
        })
        const result = CreditUsagePolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.creditsRemaining.bonus).toBeLessThan(10)
          expect(result.value.creditsRemaining.regular).toBe(50)
        }
      })
    })
  })

  describe('getVerificationCredits', () => {
    it('should return 1 for ai_only', () => {
      expect(CreditUsagePolicy.getVerificationCredits('ai_only')).toBe(1)
    })

    it('should return 3 for bank_confirmed', () => {
      expect(CreditUsagePolicy.getVerificationCredits('bank_confirmed')).toBe(3)
    })

    it('should return 5 for full', () => {
      expect(CreditUsagePolicy.getVerificationCredits('full')).toBe(5)
    })
  })

  describe('getFreeAllowance', () => {
    it('should return correct allowance for free tier', () => {
      expect(CreditUsagePolicy.getFreeAllowance('free', 'verification_ai_only')).toBe(2)
      expect(CreditUsagePolicy.getFreeAllowance('free', 'verification_bank_confirmed')).toBe(0)
    })

    it('should return correct allowance for basic tier', () => {
      expect(CreditUsagePolicy.getFreeAllowance('basic', 'verification_ai_only')).toBe(5)
      expect(CreditUsagePolicy.getFreeAllowance('basic', 'verification_bank_confirmed')).toBe(2)
    })

    it('should return Infinity for unlimited operations', () => {
      expect(CreditUsagePolicy.getFreeAllowance('pro', 'document_share')).toBe(Infinity)
    })
  })

  describe('isFreeForTier', () => {
    it('should return true for operations with free allowance', () => {
      expect(CreditUsagePolicy.isFreeForTier('basic', 'verification_ai_only')).toBe(true)
    })

    it('should return false for operations without free allowance', () => {
      expect(CreditUsagePolicy.isFreeForTier('free', 'premium_report')).toBe(false)
    })
  })

  describe('getTierDiscount', () => {
    it('should return correct discounts', () => {
      expect(CreditUsagePolicy.getTierDiscount('free')).toBe(0)
      expect(CreditUsagePolicy.getTierDiscount('basic')).toBe(0.05)
      expect(CreditUsagePolicy.getTierDiscount('pro')).toBe(0.1)
      expect(CreditUsagePolicy.getTierDiscount('enterprise')).toBe(0.2)
    })
  })

  describe('estimateMonthlyUsage', () => {
    it('should estimate monthly usage correctly', () => {
      const usage = CreditUsagePolicy.estimateMonthlyUsage('basic', {
        verification_ai_only: 10,
        verification_bank_confirmed: 5,
        verification_full: 0,
        document_share: 20,
        bulk_export: 0,
        api_call: 30,
        premium_report: 0,
      })

      expect(usage.totalCredits).toBeGreaterThan(0)
      expect(usage.breakdown.length).toBeGreaterThan(0)
    })

    it('should account for free allowances in estimate', () => {
      const usage = CreditUsagePolicy.estimateMonthlyUsage('basic', {
        verification_ai_only: 3, // All within free allowance (5)
        verification_bank_confirmed: 0,
        verification_full: 0,
        document_share: 0,
        bulk_export: 0,
        api_call: 0,
        premium_report: 0,
      })

      expect(usage.totalCredits).toBe(0)
      expect(usage.breakdown[0]?.freeUsed).toBe(3)
    })
  })

  describe('getOperationCosts', () => {
    it('should return all operation costs', () => {
      const costs = CreditUsagePolicy.getOperationCosts()

      expect(costs.verification_ai_only).toBe(1)
      expect(costs.verification_bank_confirmed).toBe(3)
      expect(costs.verification_full).toBe(5)
      expect(costs.document_share).toBe(0)
      expect(costs.premium_report).toBe(10)
    })
  })
})
