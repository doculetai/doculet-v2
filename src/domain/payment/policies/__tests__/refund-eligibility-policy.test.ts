/**
 * Refund Eligibility Policy Tests
 *
 * Tests for the policy that determines if a payment is eligible
 * for a refund based on business rules.
 */

import { describe, it, expect } from 'vitest'
import {
  RefundEligibilityPolicy,
  type RefundEligibilityContext,
} from '../refund-eligibility-policy'
import { Result } from '@/domain/shared/types'

describe('RefundEligibilityPolicy', () => {
  const now = new Date()
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const createBaseContext = (overrides: Partial<RefundEligibilityContext> = {}): RefundEligibilityContext => ({
    transactionId: 'txn_123',
    transactionStatus: 'completed',
    paymentMethod: 'card',
    amountKobo: 100000, // 1,000 NGN
    completedAt: oneWeekAgo,
    currentDate: now,
    creditsUsed: 0,
    creditsPurchased: 10,
    isSubscriptionPayment: false,
    userPreviousRefunds: 0,
    userTotalTransactions: 10,
    isRefundAbuseFlagged: false,
    isAdminInitiated: false,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('successful refund eligibility', () => {
      it('should be eligible when all criteria are met', () => {
        const context = createBaseContext()
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.blockingReasons).toHaveLength(0)
          expect(result.value.maxRefundableAmountKobo).toBe(100000)
        }
      })

      it('should return full amount when no credits used', () => {
        const context = createBaseContext({
          amountKobo: 500000,
          creditsUsed: 0,
          creditsPurchased: 50,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.maxRefundableAmountKobo).toBe(500000)
          expect(result.value.partialRefundAvailable).toBe(false)
        }
      })
    })

    describe('transaction status criterion', () => {
      it('should deny refund for pending transactions', () => {
        const context = createBaseContext({ transactionStatus: 'pending' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('pending'))).toBe(true)
        }
      })

      it('should deny refund for failed transactions', () => {
        const context = createBaseContext({ transactionStatus: 'failed' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('failed'))).toBe(true)
        }
      })

      it('should deny refund for already refunded transactions', () => {
        const context = createBaseContext({ transactionStatus: 'refunded' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('refunded'))).toBe(true)
        }
      })

      it('should deny refund for partially refunded transactions', () => {
        const context = createBaseContext({ transactionStatus: 'partially_refunded' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
        }
      })
    })

    describe('payment method criterion', () => {
      it('should allow refund for card payments', () => {
        const context = createBaseContext({ paymentMethod: 'card' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Payment Method')?.passed).toBe(true)
        }
      })

      it('should allow refund for bank transfer payments', () => {
        const context = createBaseContext({ paymentMethod: 'bank_transfer' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Payment Method')?.passed).toBe(true)
        }
      })

      it('should allow refund for USSD payments', () => {
        const context = createBaseContext({ paymentMethod: 'ussd' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Payment Method')?.passed).toBe(true)
        }
      })

      it('should deny refund for credits payments', () => {
        const context = createBaseContext({ paymentMethod: 'credits' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('credits'))).toBe(true)
          expect(result.value.alternativeSuggestion).toContain('non-refundable')
        }
      })

      it('should deny refund for promo code payments', () => {
        const context = createBaseContext({ paymentMethod: 'promo_code' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.alternativeSuggestion).toContain('non-refundable')
        }
      })
    })

    describe('refund window criterion', () => {
      it('should allow refund within 14 days for standard users', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Refund Window')?.passed).toBe(true)
        }
      })

      it('should deny refund after 14 days for standard users', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('days old'))).toBe(true)
        }
      })

      it('should allow extended window for admin-initiated refunds', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
          isAdminInitiated: true,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Refund Window')?.passed).toBe(true)
        }
      })

      it('should deny even admin refunds after 90 days', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 100 * 24 * 60 * 60 * 1000),
          isAdminInitiated: true,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
        }
      })

      it('should allow refund on the exact boundary day (14 days)', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000),
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Refund Window')?.passed).toBe(true)
        }
      })
    })

    describe('minimum amount criterion', () => {
      it('should deny refund for amounts below minimum', () => {
        const context = createBaseContext({ amountKobo: 10000 }) // 100 NGN
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('minimum'))).toBe(true)
        }
      })

      it('should allow refund at exactly minimum amount', () => {
        const policy = RefundEligibilityPolicy.getPolicy()
        const context = createBaseContext({ amountKobo: policy.minimumRefundAmountKobo })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Minimum Amount')?.passed).toBe(true)
        }
      })
    })

    describe('credits usage criterion', () => {
      it('should allow partial refund when some credits used', () => {
        const context = createBaseContext({
          amountKobo: 100000,
          creditsPurchased: 10,
          creditsUsed: 3, // 30% used
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.partialRefundAvailable).toBe(true)
          expect(result.value.maxRefundableAmountKobo).toBe(70000) // 70% of 100000
        }
      })

      it('should deny refund when all credits used', () => {
        const context = createBaseContext({
          amountKobo: 100000,
          creditsPurchased: 10,
          creditsUsed: 10,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.maxRefundableAmountKobo).toBe(0)
          expect(result.value.partialRefundAvailable).toBe(false)
        }
      })

      it('should not allow partial refund below minimum amount', () => {
        const context = createBaseContext({
          amountKobo: 60000, // 600 NGN
          creditsPurchased: 10,
          creditsUsed: 9, // 90% used, leaving 6000 kobo (60 NGN)
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.partialRefundAvailable).toBe(false)
        }
      })
    })

    describe('refund abuse criterion', () => {
      it('should deny refund for flagged users', () => {
        const context = createBaseContext({ isRefundAbuseFlagged: true })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('abuse'))).toBe(true)
          expect(result.value.alternativeSuggestion).toContain('contact support')
        }
      })
    })

    describe('refund rate criterion', () => {
      it('should deny refund when refund rate exceeds threshold', () => {
        const context = createBaseContext({
          userPreviousRefunds: 3,
          userTotalTransactions: 10, // 30% refund rate
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('rate'))).toBe(true)
        }
      })

      it('should allow refund when rate is below threshold', () => {
        const context = createBaseContext({
          userPreviousRefunds: 1,
          userTotalTransactions: 20, // 5% refund rate
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })

      it('should not check rate when insufficient transactions', () => {
        const context = createBaseContext({
          userPreviousRefunds: 2,
          userTotalTransactions: 3, // Below minimum for rate check
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.some(c => c.name === 'Refund Rate')).toBe(false)
        }
      })

      it('should bypass rate check for admin-initiated refunds', () => {
        const context = createBaseContext({
          userPreviousRefunds: 5,
          userTotalTransactions: 10, // 50% rate
          isAdminInitiated: true,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const rateCriterion = result.value.criteria.find(c => c.name === 'Refund Rate')
          expect(rateCriterion?.required).toBe(false)
        }
      })
    })

    describe('subscription payment criterion', () => {
      it('should allow refund within 3-day grace period', () => {
        const subscriptionStart = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          isSubscriptionPayment: true,
          subscriptionCycleStart: subscriptionStart,
          completedAt: subscriptionStart,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Subscription Grace Period')?.passed).toBe(true)
        }
      })

      it('should deny refund after 3-day grace period', () => {
        const subscriptionStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          isSubscriptionPayment: true,
          subscriptionCycleStart: subscriptionStart,
          completedAt: subscriptionStart,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.some(r => r.includes('grace period'))).toBe(true)
        }
      })

      it('should allow refund on exactly day 3', () => {
        const subscriptionStart = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)
        const context = createBaseContext({
          isSubscriptionPayment: true,
          subscriptionCycleStart: subscriptionStart,
          completedAt: subscriptionStart,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.criteria.find(c => c.name === 'Subscription Grace Period')?.passed).toBe(true)
        }
      })
    })

    describe('processing time estimation', () => {
      it('should estimate 5 days for card refunds', () => {
        const context = createBaseContext({ paymentMethod: 'card' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.estimatedProcessingDays).toBe(5)
        }
      })

      it('should estimate 7 days for bank transfer refunds', () => {
        const context = createBaseContext({ paymentMethod: 'bank_transfer' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.estimatedProcessingDays).toBe(7)
        }
      })

      it('should estimate 0 days for credits', () => {
        const context = createBaseContext({ paymentMethod: 'credits' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.estimatedProcessingDays).toBe(0)
        }
      })
    })

    describe('reason generation', () => {
      it('should generate full refund available message', () => {
        const context = createBaseContext()
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Full refund')
        }
      })

      it('should generate partial refund message when credits used', () => {
        const context = createBaseContext({
          creditsUsed: 3,
          creditsPurchased: 10,
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Partial refund')
        }
      })

      it('should generate single blocking reason message', () => {
        const context = createBaseContext({ transactionStatus: 'pending' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('not available')
        }
      })
    })

    describe('alternative suggestions', () => {
      it('should suggest contacting support for window violations', () => {
        const context = createBaseContext({
          completedAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
        })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.alternativeSuggestion).toContain('Contact customer support')
        }
      })

      it('should explain non-refundable credits', () => {
        const context = createBaseContext({ paymentMethod: 'credits' })
        const result = RefundEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.alternativeSuggestion).toContain('remain in your account')
        }
      })
    })

    describe('getPolicy', () => {
      it('should return copy of policy configuration', () => {
        const policy = RefundEligibilityPolicy.getPolicy()

        expect(policy.standardRefundWindowDays).toBe(14)
        expect(policy.adminRefundWindowDays).toBe(90)
        expect(policy.minimumRefundAmountKobo).toBe(50000)
        expect(policy.maxRefundRate).toBe(0.2)
        expect(policy.refundablePaymentMethods).toContain('card')
        expect(policy.refundablePaymentMethods).toContain('bank_transfer')
        expect(policy.refundablePaymentMethods).toContain('ussd')
      })
    })
  })
})
