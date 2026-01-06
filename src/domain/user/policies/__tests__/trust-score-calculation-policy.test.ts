/**
 * Trust Score Calculation Policy Tests
 *
 * Tests for the policy that calculates a user's trust score based on
 * their verification history, account behavior, and various trust factors.
 */

import { describe, it, expect } from 'vitest'
import {
  TrustScoreCalculationPolicy,
  type TrustScoreContext,
  type VerificationRecord,
} from '../trust-score-calculation-policy'
import { Result } from '@/domain/shared/types'

describe('TrustScoreCalculationPolicy', () => {
  const now = new Date()
  const oneMonthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const createVerificationRecord = (
    outcome: 'approved' | 'rejected' | 'expired' | 'cancelled',
    hadFraudSignals: boolean = false
  ): VerificationRecord => ({
    id: `ver_${Math.random().toString(36).substr(2, 9)}`,
    outcome,
    trustScoreAtTime: 75,
    completedAt: oneMonthAgo,
    tier: 'bank_confirmed',
    hadFraudSignals,
    wasManuallyReviewed: false,
  })

  const createBaseContext = (overrides: Partial<TrustScoreContext> = {}): TrustScoreContext => ({
    userId: 'user_123',
    verificationHistory: [],
    accountAgeDays: 90,
    hasVerifiedIdentity: true,
    hasVerifiedEmail: true,
    hasVerifiedPhone: true,
    has2FAEnabled: true,
    hasLinkedBankAccount: true,
    activeSponsorships: 0,
    subscriptionTier: 'basic',
    chargebackCount: 0,
    successfulReferrals: 0,
    currentDate: now,
    daysSinceLastActivity: 3,
    ...overrides,
  })

  describe('calculate', () => {
    describe('verification history factors', () => {
      it('should give neutral score for users with no verification history', () => {
        const context = createBaseContext({ verificationHistory: [] })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const approvalFactor = result.value.factors.find(
            f => f.name === 'Verification Approval Rate'
          )
          expect(approvalFactor?.score).toBe(50)
          expect(approvalFactor?.impact).toBe('neutral')
          expect(result.value.improvementRecommendations.some(
            r => r.includes('first verification')
          )).toBe(true)
        }
      })

      it('should calculate high score for 100% approval rate', () => {
        const context = createBaseContext({
          verificationHistory: [
            createVerificationRecord('approved'),
            createVerificationRecord('approved'),
            createVerificationRecord('approved'),
          ],
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const approvalFactor = result.value.factors.find(
            f => f.name === 'Verification Approval Rate'
          )
          expect(approvalFactor?.score).toBe(100)
          expect(approvalFactor?.impact).toBe('positive')
        }
      })

      it('should calculate score based on actual approval rate', () => {
        const context = createBaseContext({
          verificationHistory: [
            createVerificationRecord('approved'),
            createVerificationRecord('approved'),
            createVerificationRecord('rejected'),
            createVerificationRecord('approved'),
          ],
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const approvalFactor = result.value.factors.find(
            f => f.name === 'Verification Approval Rate'
          )
          expect(approvalFactor?.score).toBe(75) // 3/4 = 75%
        }
      })

      it('should flag low approval rate as negative impact', () => {
        const context = createBaseContext({
          verificationHistory: [
            createVerificationRecord('approved'),
            createVerificationRecord('rejected'),
            createVerificationRecord('rejected'),
            createVerificationRecord('rejected'),
          ],
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const approvalFactor = result.value.factors.find(
            f => f.name === 'Verification Approval Rate'
          )
          expect(approvalFactor?.impact).toBe('negative')
          expect(result.value.riskIndicators.some(r => r.includes('Low verification'))).toBe(true)
        }
      })

      it('should calculate verification volume score', () => {
        const context = createBaseContext({
          verificationHistory: Array(10).fill(null).map(() => createVerificationRecord('approved')),
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const volumeFactor = result.value.factors.find(f => f.name === 'Verification Volume')
          expect(volumeFactor?.score).toBe(100) // Max at 10 verifications
        }
      })

      it('should penalize fraud signals in verification history', () => {
        const context = createBaseContext({
          verificationHistory: [
            createVerificationRecord('approved', true),
            createVerificationRecord('approved', true),
            createVerificationRecord('approved', false),
          ],
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const fraudFactor = result.value.factors.find(f => f.name === 'Clean Verification History')
          expect(fraudFactor?.score).toBeLessThan(100)
          expect(result.value.riskIndicators.some(r => r.includes('fraud signals'))).toBe(true)
        }
      })

      it('should give full clean history score with no fraud signals', () => {
        const context = createBaseContext({
          verificationHistory: [
            createVerificationRecord('approved', false),
            createVerificationRecord('approved', false),
          ],
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const fraudFactor = result.value.factors.find(f => f.name === 'Clean Verification History')
          expect(fraudFactor?.score).toBe(100)
        }
      })
    })

    describe('account security factors', () => {
      it('should give full score for verified identity', () => {
        const context = createBaseContext({ hasVerifiedIdentity: true })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const identityFactor = result.value.factors.find(f => f.name === 'Identity Verified')
          expect(identityFactor?.score).toBe(100)
          expect(identityFactor?.impact).toBe('positive')
        }
      })

      it('should recommend identity verification when not verified', () => {
        const context = createBaseContext({ hasVerifiedIdentity: false })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const identityFactor = result.value.factors.find(f => f.name === 'Identity Verified')
          expect(identityFactor?.score).toBe(0)
          expect(result.value.improvementRecommendations.some(r => r.includes('identity'))).toBe(true)
        }
      })

      it('should give score for verified email', () => {
        const context = createBaseContext({ hasVerifiedEmail: true })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const emailFactor = result.value.factors.find(f => f.name === 'Email Verified')
          expect(emailFactor?.score).toBe(100)
        }
      })

      it('should recommend email verification when not verified', () => {
        const context = createBaseContext({ hasVerifiedEmail: false })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.improvementRecommendations.some(r => r.includes('email'))).toBe(true)
        }
      })

      it('should give score for verified phone', () => {
        const context = createBaseContext({ hasVerifiedPhone: true })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const phoneFactor = result.value.factors.find(f => f.name === 'Phone Verified')
          expect(phoneFactor?.score).toBe(100)
        }
      })

      it('should give score for 2FA enabled', () => {
        const context = createBaseContext({ has2FAEnabled: true })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const twoFAFactor = result.value.factors.find(f => f.name === 'Two-Factor Authentication')
          expect(twoFAFactor?.score).toBe(100)
        }
      })

      it('should recommend 2FA when not enabled', () => {
        const context = createBaseContext({ has2FAEnabled: false })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.improvementRecommendations.some(r => r.includes('two-factor'))).toBe(true)
        }
      })

      it('should give score for linked bank account', () => {
        const context = createBaseContext({ hasLinkedBankAccount: true })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const bankFactor = result.value.factors.find(f => f.name === 'Bank Account Linked')
          expect(bankFactor?.score).toBe(100)
        }
      })
    })

    describe('account standing factors', () => {
      it('should calculate account age score', () => {
        const context = createBaseContext({ accountAgeDays: 365 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const ageFactor = result.value.factors.find(f => f.name === 'Account Age')
          expect(ageFactor?.score).toBe(100) // Max at 365 days
        }
      })

      it('should scale account age for new accounts', () => {
        const context = createBaseContext({ accountAgeDays: 182 }) // ~6 months
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const ageFactor = result.value.factors.find(f => f.name === 'Account Age')
          expect(ageFactor?.score).toBe(50) // 182/365 = ~50%
        }
      })

      it('should penalize chargebacks', () => {
        const context = createBaseContext({ chargebackCount: 2 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const chargebackFactor = result.value.factors.find(f => f.name === 'No Chargebacks')
          expect(chargebackFactor?.score).toBe(0) // 100 - 2*50 = 0
          expect(chargebackFactor?.impact).toBe('negative')
          expect(result.value.riskIndicators.some(r => r.includes('chargeback'))).toBe(true)
        }
      })

      it('should give full score for no chargebacks', () => {
        const context = createBaseContext({ chargebackCount: 0 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const chargebackFactor = result.value.factors.find(f => f.name === 'No Chargebacks')
          expect(chargebackFactor?.score).toBe(100)
          expect(chargebackFactor?.impact).toBe('positive')
        }
      })

      it('should give higher score for paid subscriptions', () => {
        const freeContext = createBaseContext({ subscriptionTier: 'free' })
        const proContext = createBaseContext({ subscriptionTier: 'pro' })
        const enterpriseContext = createBaseContext({ subscriptionTier: 'enterprise' })

        const freeResult = TrustScoreCalculationPolicy.calculate(freeContext)
        const proResult = TrustScoreCalculationPolicy.calculate(proContext)
        const enterpriseResult = TrustScoreCalculationPolicy.calculate(enterpriseContext)

        expect(Result.isOk(freeResult)).toBe(true)
        expect(Result.isOk(proResult)).toBe(true)
        expect(Result.isOk(enterpriseResult)).toBe(true)

        if (Result.isOk(freeResult) && Result.isOk(proResult) && Result.isOk(enterpriseResult)) {
          const freeTierScore = freeResult.value.factors.find(f => f.name === 'Subscription Tier')?.score ?? 0
          const proTierScore = proResult.value.factors.find(f => f.name === 'Subscription Tier')?.score ?? 0
          const enterpriseTierScore = enterpriseResult.value.factors.find(f => f.name === 'Subscription Tier')?.score ?? 0

          expect(proTierScore).toBeGreaterThan(freeTierScore)
          expect(enterpriseTierScore).toBeGreaterThan(proTierScore)
        }
      })

      it('should recommend subscription upgrade for free users', () => {
        const context = createBaseContext({ subscriptionTier: 'free' })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.improvementRecommendations.some(r => r.includes('subscription'))).toBe(true)
        }
      })
    })

    describe('engagement factors', () => {
      it('should give score for active sponsorships', () => {
        const context = createBaseContext({ activeSponsorships: 2 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const sponsorshipFactor = result.value.factors.find(f => f.name === 'Active Sponsorships')
          expect(sponsorshipFactor?.score).toBe(50) // 2 * 25 = 50
          expect(sponsorshipFactor?.impact).toBe('positive')
        }
      })

      it('should cap sponsorship score at 100', () => {
        const context = createBaseContext({ activeSponsorships: 10 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const sponsorshipFactor = result.value.factors.find(f => f.name === 'Active Sponsorships')
          expect(sponsorshipFactor?.score).toBe(100)
        }
      })

      it('should give score for successful referrals', () => {
        const context = createBaseContext({ successfulReferrals: 3 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const referralFactor = result.value.factors.find(f => f.name === 'Successful Referrals')
          expect(referralFactor?.score).toBe(60) // 3 * 20 = 60
        }
      })

      it('should recommend referrals when none', () => {
        const context = createBaseContext({ successfulReferrals: 0 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.improvementRecommendations.some(r => r.includes('Refer friends'))).toBe(true)
        }
      })

      it('should give high score for recent activity', () => {
        const context = createBaseContext({ daysSinceLastActivity: 3 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const activityFactor = result.value.factors.find(f => f.name === 'Recent Activity')
          expect(activityFactor?.score).toBe(100)
          expect(activityFactor?.impact).toBe('positive')
        }
      })

      it('should penalize long inactivity', () => {
        const context = createBaseContext({ daysSinceLastActivity: 120 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const activityFactor = result.value.factors.find(f => f.name === 'Recent Activity')
          expect(activityFactor?.score).toBe(25)
          expect(activityFactor?.impact).toBe('negative')
        }
      })
    })

    describe('score calculation', () => {
      it('should calculate weighted trust score', () => {
        const context = createBaseContext()
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.score).toBeGreaterThanOrEqual(0)
          expect(result.value.score).toBeLessThanOrEqual(100)
        }
      })

      it('should return TrustScore value object', () => {
        const context = createBaseContext()
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.trustScore).toBeDefined()
          expect(result.value.trustScore.value).toBe(result.value.score)
        }
      })

      it('should calculate score change from previous', () => {
        const context = createBaseContext({ previousTrustScore: 60 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.changeFromPrevious).toBeDefined()
          expect(result.value.changeFromPrevious).toBe(result.value.score - 60)
        }
      })

      it('should not include change when no previous score', () => {
        const context = createBaseContext()
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.changeFromPrevious).toBeUndefined()
        }
      })
    })

    describe('confidence level', () => {
      it('should reflect trust score confidence level', () => {
        const highContext = createBaseContext({
          verificationHistory: Array(10).fill(null).map(() => createVerificationRecord('approved')),
          accountAgeDays: 400,
        })
        const result = TrustScoreCalculationPolicy.calculate(highContext)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(['high', 'medium', 'low', 'very_low']).toContain(result.value.confidenceLevel)
        }
      })
    })

    describe('category scores', () => {
      it('should provide category score breakdown', () => {
        const context = createBaseContext()
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.categoryScores.length).toBeGreaterThan(0)

          const categories = result.value.categoryScores.map(c => c.category.toLowerCase())
          expect(categories).toContain('verification')
          expect(categories).toContain('account')
          expect(categories).toContain('behavior')
          expect(categories).toContain('engagement')
        }
      })

      it('should calculate category percentages', () => {
        const context = createBaseContext()
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          for (const category of result.value.categoryScores) {
            expect(category.percentage).toBeGreaterThanOrEqual(0)
            expect(category.percentage).toBeLessThanOrEqual(100)
          }
        }
      })
    })

    describe('reason generation', () => {
      it('should mention score increase in reason', () => {
        const context = createBaseContext({ previousTrustScore: 50 })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.changeFromPrevious && result.value.changeFromPrevious > 0) {
            expect(result.value.reason).toContain('increased')
          }
        }
      })

      it('should mention strengths in reason', () => {
        const context = createBaseContext({
          verificationHistory: Array(10).fill(null).map(() => createVerificationRecord('approved')),
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Strengths')
        }
      })

      it('should mention areas to improve when applicable', () => {
        const context = createBaseContext({
          hasVerifiedIdentity: false,
          hasVerifiedEmail: false,
          has2FAEnabled: false,
        })
        const result = TrustScoreCalculationPolicy.calculate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('improve')
        }
      })
    })

    describe('getFactorWeights', () => {
      it('should return all factor weights', () => {
        const weights = TrustScoreCalculationPolicy.getFactorWeights()

        expect(weights.verificationApprovalRate).toBe(0.20)
        expect(weights.verificationVolume).toBe(0.10)
        expect(weights.noFraudSignals).toBe(0.10)
        expect(weights.identityVerified).toBe(0.10)
        expect(weights.emailVerified).toBe(0.03)
        expect(weights.phoneVerified).toBe(0.03)
        expect(weights.twoFactorEnabled).toBe(0.05)
        expect(weights.bankAccountLinked).toBe(0.04)
        expect(weights.accountAge).toBe(0.08)
        expect(weights.noChargebacks).toBe(0.07)
        expect(weights.subscriptionTier).toBe(0.05)
        expect(weights.sponsorships).toBe(0.05)
        expect(weights.referrals).toBe(0.05)
        expect(weights.activityRecency).toBe(0.05)
      })

      it('should have weights summing to 1.0', () => {
        const weights = TrustScoreCalculationPolicy.getFactorWeights()
        const total = Object.values(weights).reduce((sum, w) => sum + w, 0)

        expect(total).toBeCloseTo(1.0, 5)
      })
    })
  })
})
