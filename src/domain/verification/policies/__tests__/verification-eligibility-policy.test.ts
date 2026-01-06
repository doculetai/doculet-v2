/**
 * Verification Eligibility Policy Tests
 *
 * Tests for the policy that determines if a document/user is
 * eligible for verification.
 */

import { describe, it, expect } from 'vitest'
import {
  VerificationEligibilityPolicy,
  type VerificationEligibilityContext,
} from '../verification-eligibility-policy'
import { Result } from '@/domain/shared/types'

describe('VerificationEligibilityPolicy', () => {
  const createBaseContext = (
    overrides: Partial<VerificationEligibilityContext> = {}
  ): VerificationEligibilityContext => {
    return {
      documentType: 'bank_statement',
      userStatus: 'active',
      verificationHistory: [],
      hasIdentityVerification: true,
      hasBankAccountLinked: true,
      pendingVerificationsCount: 0,
      accountCreatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
      recentRejectionCount: 0,
      hasActiveSubscription: true,
      creditBalance: 100,
      creditsRequired: 5,
      hasFraudFlag: false,
      trustScore: 80,
      ...overrides,
    }
  }

  describe('evaluate', () => {
    describe('successful eligibility scenarios', () => {
      it('should be eligible when all criteria are met', () => {
        const context = createBaseContext()
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.restrictions).toHaveLength(0)
        }
      })

      it('should be eligible with minimum required criteria', () => {
        const context = createBaseContext({
          hasActiveSubscription: false,
          hasBankAccountLinked: false,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('user status criterion', () => {
      it('should deny when user status is pending', () => {
        const context = createBaseContext({ userStatus: 'pending' })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'suspension')).toBe(true)
          expect(result.value.restrictions.some((r) => r.description.includes('pending'))).toBe(
            true
          )
        }
      })

      it('should deny when user status is suspended', () => {
        const context = createBaseContext({ userStatus: 'suspended' })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'suspension')).toBe(true)
        }
      })

      it('should deny when user status is blocked', () => {
        const context = createBaseContext({ userStatus: 'blocked' })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
        }
      })
    })

    describe('fraud flag criterion', () => {
      it('should deny when user has fraud flag', () => {
        const context = createBaseContext({ hasFraudFlag: true })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.description.includes('suspicious'))).toBe(
            true
          )
        }
      })
    })

    describe('pending verifications limit criterion', () => {
      it('should deny when at pending verifications limit', () => {
        const context = createBaseContext({ pendingVerificationsCount: 3 })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'limit')).toBe(true)
        }
      })

      it('should allow when under pending verifications limit', () => {
        const context = createBaseContext({ pendingVerificationsCount: 2 })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('recent rejection limit criterion', () => {
      it('should deny when at rejection limit', () => {
        const context = createBaseContext({ recentRejectionCount: 5 })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'cooldown')).toBe(true)
        }
      })

      it('should allow when under rejection limit', () => {
        const context = createBaseContext({ recentRejectionCount: 4 })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('identity verification criterion', () => {
      it('should deny bank_statement when identity not verified', () => {
        const context = createBaseContext({
          documentType: 'bank_statement',
          hasIdentityVerification: false,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'requirement')).toBe(true)
          expect(result.value.restrictions.some((r) => r.description.includes('Identity'))).toBe(
            true
          )
        }
      })

      it('should deny proof_of_funds when identity not verified', () => {
        const context = createBaseContext({
          documentType: 'proof_of_funds',
          hasIdentityVerification: false,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
        }
      })

      it('should allow sponsorship_letter without identity verification', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter',
          hasIdentityVerification: false,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('credit balance criterion', () => {
      it('should deny when insufficient credits', () => {
        const context = createBaseContext({
          creditBalance: 2,
          creditsRequired: 5,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.type === 'balance')).toBe(true)
        }
      })

      it('should allow when credits are exactly sufficient', () => {
        const context = createBaseContext({
          creditBalance: 5,
          creditsRequired: 5,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('trust score criterion', () => {
      it('should deny when trust score is below minimum', () => {
        const context = createBaseContext({
          documentType: 'sponsorship_letter', // Not high-value
          trustScore: 15,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.restrictions.some((r) => r.description.includes('Trust score'))).toBe(
            true
          )
        }
      })

      it('should require higher trust score for high-value documents', () => {
        const context = createBaseContext({
          documentType: 'bank_statement', // High-value
          trustScore: 30,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
        }
      })

      it('should allow high-value document with adequate trust score', () => {
        const context = createBaseContext({
          documentType: 'bank_statement',
          trustScore: 50,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
        }
      })
    })

    describe('reason generation', () => {
      it('should generate eligibility reason', () => {
        const context = createBaseContext()
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('eligible')
        }
      })

      it('should generate denial reason for single restriction', () => {
        const context = createBaseContext({ userStatus: 'suspended' })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('suspended')
        }
      })

      it('should generate denial reason for multiple restrictions', () => {
        const context = createBaseContext({
          userStatus: 'suspended',
          hasFraudFlag: true,
          creditBalance: 0,
        })
        const result = VerificationEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('requirements')
        }
      })
    })
  })

  describe('canVerifyDocumentType', () => {
    it('should allow verification for active user with identity', () => {
      const result = VerificationEligibilityPolicy.canVerifyDocumentType(
        'bank_statement',
        'active',
        true
      )

      expect(result.canVerify).toBe(true)
    })

    it('should deny for suspended user', () => {
      const result = VerificationEligibilityPolicy.canVerifyDocumentType(
        'bank_statement',
        'suspended',
        true
      )

      expect(result.canVerify).toBe(false)
      expect(result.reason).toContain('suspended')
    })

    it('should deny bank_statement without identity verification', () => {
      const result = VerificationEligibilityPolicy.canVerifyDocumentType(
        'bank_statement',
        'active',
        false
      )

      expect(result.canVerify).toBe(false)
      expect(result.reason).toContain('Identity verification required')
    })
  })

  describe('getDocumentTypeRequirements', () => {
    it('should return requirements for bank_statement', () => {
      const requirements = VerificationEligibilityPolicy.getDocumentTypeRequirements('bank_statement')

      expect(requirements.requiresIdentityVerification).toBe(true)
      expect(requirements.requiresBankLinking).toBe(true)
      expect(requirements.isHighValue).toBe(true)
      expect(requirements.minTrustScore).toBe(40)
    })

    it('should return requirements for sponsorship_letter', () => {
      const requirements = VerificationEligibilityPolicy.getDocumentTypeRequirements('sponsorship_letter')

      expect(requirements.requiresIdentityVerification).toBe(false)
      expect(requirements.requiresBankLinking).toBe(false)
      expect(requirements.isHighValue).toBe(false)
      expect(requirements.minTrustScore).toBe(20)
    })
  })

  describe('getThresholds', () => {
    it('should return threshold configuration', () => {
      const thresholds = VerificationEligibilityPolicy.getThresholds()

      expect(thresholds.maxPendingVerifications).toBe(3)
      expect(thresholds.maxRecentRejections).toBe(5)
      expect(thresholds.minTrustScore).toBe(20)
      expect(thresholds.minTrustScoreHighValue).toBe(40)
    })
  })
})
