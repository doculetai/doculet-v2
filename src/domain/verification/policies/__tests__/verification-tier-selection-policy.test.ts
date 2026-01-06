/**
 * Verification Tier Selection Policy Tests
 *
 * Tests for the policy that determines which verification tier to use
 * based on document type, user trust score, risk level, and other factors.
 */

import { describe, it, expect } from 'vitest'
import {
  VerificationTierSelectionPolicy,
  type TierSelectionContext,
} from '../verification-tier-selection-policy'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { Result } from '@/domain/shared/types'

describe('VerificationTierSelectionPolicy', () => {
  const createBaseContext = (overrides: Partial<TierSelectionContext> = {}): TierSelectionContext => ({
    documentType: 'bank_statement',
    previousVerificationCount: 0,
    recentFailedVerifications: 0,
    isFirstTimeUser: false,
    containsHighValueClaims: false,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('document type default tiers', () => {
      it('should select bank_confirmed tier for bank_statement documents', () => {
        const context = createBaseContext({ documentType: 'bank_statement' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
        }
      })

      it('should select full tier for proof_of_funds documents', () => {
        const context = createBaseContext({ documentType: 'proof_of_funds' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })

      it('should select ai_only tier for sponsorship_letter documents', () => {
        const context = createBaseContext({ documentType: 'sponsorship_letter' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
        }
      })

      it('should select full tier for identity_document', () => {
        const context = createBaseContext({ documentType: 'identity_document' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })

      it('should select ai_only tier for employment_letter', () => {
        const context = createBaseContext({ documentType: 'employment_letter' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
        }
      })

      it('should select bank_confirmed tier for tax_return', () => {
        const context = createBaseContext({ documentType: 'tax_return' })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
        }
      })
    })

    describe('trust score impact', () => {
      it('should upgrade to full tier when trust score is very low', () => {
        const trustScoreResult = TrustScore.create(30)
        expect(Result.isOk(trustScoreResult)).toBe(true)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'employment_letter', // Normally ai_only
          userTrustScore: trustScoreResult.value,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
          expect(result.value.wasUpgraded).toBe(true)
          expect(result.value.factors.some(f => f.name === 'Low Trust Score')).toBe(true)
        }
      })

      it('should downgrade from full to bank_confirmed when trust score is high', () => {
        const trustScoreResult = TrustScore.create(90)
        expect(Result.isOk(trustScoreResult)).toBe(true)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'proof_of_funds', // Normally full
          userTrustScore: trustScoreResult.value,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
          expect(result.value.factors.some(f => f.name === 'High Trust Score')).toBe(true)
        }
      })

      it('should keep neutral factor when trust score is acceptable', () => {
        const trustScoreResult = TrustScore.create(75)
        expect(Result.isOk(trustScoreResult)).toBe(true)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'bank_statement',
          userTrustScore: trustScoreResult.value,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const trustFactor = result.value.factors.find(f => f.name === 'Trust Score')
          expect(trustFactor?.impact).toBe('neutral')
        }
      })
    })

    describe('first-time user handling', () => {
      it('should upgrade tier for first-time users', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Normally ai_only
          isFirstTimeUser: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
          expect(result.value.wasUpgraded).toBe(true)
          expect(result.value.factors.some(f => f.name === 'First-Time User')).toBe(true)
        }
      })

      it('should upgrade from bank_confirmed to full for first-time users', () => {
        const context = createBaseContext({
          documentType: 'bank_statement', // Normally bank_confirmed
          isFirstTimeUser: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
          expect(result.value.wasUpgraded).toBe(true)
        }
      })
    })

    describe('failed verification history', () => {
      it('should upgrade tier when 3+ recent failed verifications', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Normally ai_only
          recentFailedVerifications: 3,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
          expect(result.value.factors.some(f =>
            f.name === 'Verification Failure History' && f.impact === 'upgrade'
          )).toBe(true)
        }
      })

      it('should not upgrade tier when fewer than 3 failed verifications', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          recentFailedVerifications: 2,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
          const historyFactor = result.value.factors.find(f => f.name === 'Verification History')
          expect(historyFactor?.impact).toBe('neutral')
        }
      })

      it('should have higher impact for 5+ failed verifications', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          recentFailedVerifications: 5,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const failureFactor = result.value.factors.find(f =>
            f.name === 'Verification Failure History'
          )
          expect(failureFactor).toBeDefined()
          expect(failureFactor?.description).toContain('5 failed verifications')
        }
      })
    })

    describe('risk level handling', () => {
      it('should upgrade to full tier for high risk level', () => {
        const context = createBaseContext({
          documentType: 'employment_letter', // Normally ai_only
          riskLevel: 'high',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
          expect(result.value.factors.some(f =>
            f.name === 'Risk Level' && f.impact === 'upgrade'
          )).toBe(true)
        }
      })

      it('should upgrade to full tier for critical risk level', () => {
        const context = createBaseContext({
          documentType: 'bank_statement', // Normally bank_confirmed
          riskLevel: 'critical',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })

      it('should upgrade to bank_confirmed for medium risk level from ai_only', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Normally ai_only
          riskLevel: 'medium',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
        }
      })

      it('should not change tier for low risk level', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          riskLevel: 'low',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
          const riskFactor = result.value.factors.find(f => f.name === 'Risk Level')
          expect(riskFactor?.impact).toBe('neutral')
        }
      })
    })

    describe('high-value claims handling', () => {
      it('should always upgrade to full tier for high-value claims', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Normally ai_only
          containsHighValueClaims: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
          expect(result.value.wasUpgraded).toBe(true)
          expect(result.value.factors.some(f => f.name === 'High-Value Claims')).toBe(true)
        }
      })

      it('should keep full tier when already full with high-value claims', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds', // Already full
          containsHighValueClaims: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })
    })

    describe('sponsor requirements', () => {
      it('should honor sponsor minimum tier requirement', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Normally ai_only
          sponsorRequiredMinimumTier: 'bank_confirmed',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
          expect(result.value.factors.some(f => f.name === 'Sponsor Requirement')).toBe(true)
        }
      })

      it('should not downgrade when sponsor requirement is lower than computed tier', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds', // Normally full
          sponsorRequiredMinimumTier: 'ai_only',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })

      it('should upgrade to full when sponsor requires it', () => {
        const context = createBaseContext({
          documentType: 'bank_statement', // Normally bank_confirmed
          sponsorRequiredMinimumTier: 'full',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })
    })

    describe('subscription tier limits', () => {
      it('should limit free tier users to ai_only', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds', // Would normally be full
          userSubscriptionTier: 'free',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
          expect(result.value.factors.some(f => f.name === 'Subscription Limit')).toBe(true)
        }
      })

      it('should limit basic tier users to bank_confirmed', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds', // Would normally be full
          userSubscriptionTier: 'basic',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('bank_confirmed')
        }
      })

      it('should allow pro tier users to access full tier', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds',
          userSubscriptionTier: 'pro',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })

      it('should allow enterprise tier users to access full tier', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds',
          userSubscriptionTier: 'enterprise',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
        }
      })
    })

    describe('confidence calculation', () => {
      it('should have higher confidence with more data points', () => {
        const trustScoreResult = TrustScore.create(80)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'bank_statement',
          userTrustScore: trustScoreResult.value,
          previousVerificationCount: 10,
          riskLevel: 'low',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.confidence).toBeGreaterThanOrEqual(80)
        }
      })

      it('should have lower confidence with conflicting factors', () => {
        const trustScoreResult = TrustScore.create(30) // Wants upgrade
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'proof_of_funds', // Already full
          userTrustScore: trustScoreResult.value,
          userSubscriptionTier: 'free', // Wants downgrade
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Should have reduced confidence due to conflicting factors
          expect(result.value.confidence).toBeLessThanOrEqual(80)
        }
      })

      it('should have base confidence when minimal data provided', () => {
        const context = createBaseContext({
          documentType: 'bank_statement',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.confidence).toBeGreaterThanOrEqual(70)
        }
      })
    })

    describe('reason generation', () => {
      it('should generate reason based on document type when no upgrades', () => {
        const context = createBaseContext({
          documentType: 'bank_statement',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Bank Confirmed')
        }
      })

      it('should generate reason mentioning upgrade when tier was upgraded', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          isFirstTimeUser: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Upgraded')
        }
      })
    })

    describe('edge cases', () => {
      it('should handle all factors combined', () => {
        const trustScoreResult = TrustScore.create(40)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          userTrustScore: trustScoreResult.value,
          isFirstTimeUser: true,
          recentFailedVerifications: 5,
          riskLevel: 'high',
          containsHighValueClaims: true,
          sponsorRequiredMinimumTier: 'full',
          userSubscriptionTier: 'enterprise',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('full')
          expect(result.value.factors.length).toBeGreaterThan(3)
        }
      })

      it('should handle unknown document type gracefully', () => {
        const context = createBaseContext({
          documentType: 'other',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.selectedTier.value).toBe('ai_only')
        }
      })

      it('should track original tier when upgraded', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          isFirstTimeUser: true,
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.wasUpgraded).toBe(true)
          expect(result.value.originalTier).toBeDefined()
          expect(result.value.originalTier?.value).toBe('ai_only')
        }
      })

      it('should not include original tier when not upgraded', () => {
        const context = createBaseContext({
          documentType: 'bank_statement',
        })
        const result = VerificationTierSelectionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.wasUpgraded).toBe(false)
          expect(result.value.originalTier).toBeUndefined()
        }
      })
    })
  })
})
