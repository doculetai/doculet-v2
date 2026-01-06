import { describe, it, expect } from 'vitest'
import {
  SponsorshipEligibilityPolicy,
  SponsorshipEligibilityContext,
} from '../sponsorship-eligibility-policy'
import { Result } from '@/domain/shared/types'

/**
 * Helper function to create a valid base context for testing
 */
const createBaseContext = (
  overrides: Partial<SponsorshipEligibilityContext> = {}
): SponsorshipEligibilityContext => ({
  sponsorUserId: 'sponsor-123',
  studentUserId: 'student-456',
  sponsorKYCStatus: 'verified',
  sponsorIdentityVerified: true,
  sponsorAccountAgeDays: 30,
  currentActiveSponsorships: 0,
  sponsorTrustScore: 75,
  sponsorSubscriptionTier: 'basic',
  relationshipType: 'parent',
  hasBankAccountVerified: true,
  totalCompletedSponsorships: 5,
  declinedSponsorships: 0,
  studentHasExistingSponsor: false,
  sameCountry: true,
  sponsorCountry: 'NG',
  studentCountry: 'NG',
  sponsorAccountStatus: 'active',
  studentAccountStatus: 'active',
  ...overrides,
})

describe('SponsorshipEligibilityPolicy', () => {
  describe('evaluate', () => {
    describe('basic eligibility', () => {
      it('should return eligible for valid sponsor with all criteria met', () => {
        const context = createBaseContext()
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.blockingReasons).toHaveLength(0)
          expect(result.value.riskLevel).toBe('low')
        }
      })

      it('should return reason when eligible with no warnings', () => {
        const context = createBaseContext({
          sponsorTrustScore: 90,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.reason).toBe('Sponsorship is eligible with no concerns.')
        }
      })

      it('should return reason when eligible with warnings', () => {
        const context = createBaseContext({
          hasBankAccountVerified: false,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true)
          expect(result.value.warnings.length).toBeGreaterThan(0)
          expect(result.value.reason).toContain('warning')
        }
      })
    })

    describe('sponsor account status criterion', () => {
      it('should pass when sponsor account is active', () => {
        const context = createBaseContext({ sponsorAccountStatus: 'active' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Sponsor Account Active')
          expect(criterion?.passed).toBe(true)
          expect(result.value.blockingReasons).not.toContain('Sponsor account is not active')
        }
      })

      it('should fail when sponsor account is suspended', () => {
        const context = createBaseContext({ sponsorAccountStatus: 'suspended' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor account is not active')
          expect(result.value.requiredActions).toContain('Resolve account suspension')
        }
      })

      it('should fail when sponsor account is pending', () => {
        const context = createBaseContext({ sponsorAccountStatus: 'pending' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor account is not active')
          expect(result.value.requiredActions).toContain('Complete account verification')
        }
      })

      it('should fail when sponsor account is deactivated', () => {
        const context = createBaseContext({ sponsorAccountStatus: 'deactivated' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor account is not active')
        }
      })
    })

    describe('student account status criterion', () => {
      it('should pass when student account is active', () => {
        const context = createBaseContext({ studentAccountStatus: 'active' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Student Account Eligible')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should pass when student account is pending', () => {
        const context = createBaseContext({ studentAccountStatus: 'pending' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Student Account Eligible')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when student account is suspended', () => {
        const context = createBaseContext({ studentAccountStatus: 'suspended' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain(
            'Student account is not eligible for sponsorship'
          )
        }
      })

      it('should fail when student account is deactivated', () => {
        const context = createBaseContext({ studentAccountStatus: 'deactivated' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain(
            'Student account is not eligible for sponsorship'
          )
        }
      })
    })

    describe('KYC status criterion', () => {
      it('should pass when KYC is verified', () => {
        const context = createBaseContext({ sponsorKYCStatus: 'verified' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'KYC Verified')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when KYC is pending', () => {
        const context = createBaseContext({ sponsorKYCStatus: 'pending' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor KYC verification incomplete')
          expect(result.value.requiredActions).toContain('Complete KYC verification')
        }
      })

      it('should fail when KYC is submitted but not verified', () => {
        const context = createBaseContext({ sponsorKYCStatus: 'submitted' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor KYC verification incomplete')
        }
      })

      it('should fail when KYC is rejected', () => {
        const context = createBaseContext({ sponsorKYCStatus: 'rejected' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor KYC verification incomplete')
        }
      })
    })

    describe('identity verification criterion', () => {
      it('should pass when identity is verified', () => {
        const context = createBaseContext({ sponsorIdentityVerified: true })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Identity Verified')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when identity is not verified', () => {
        const context = createBaseContext({ sponsorIdentityVerified: false })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Sponsor identity not verified')
          expect(result.value.requiredActions).toContain('Verify identity with BVN or NIN')
        }
      })
    })

    describe('account age criterion', () => {
      it('should pass when account age meets minimum requirement (7 days)', () => {
        const context = createBaseContext({ sponsorAccountAgeDays: 7 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Account Age')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should pass when account age exceeds minimum requirement', () => {
        const context = createBaseContext({ sponsorAccountAgeDays: 100 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Account Age')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when account age is below minimum requirement', () => {
        const context = createBaseContext({ sponsorAccountAgeDays: 6 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Account must be at least 7 days old')
        }
      })

      it('should fail for brand new accounts (0 days)', () => {
        const context = createBaseContext({ sponsorAccountAgeDays: 0 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Account must be at least 7 days old')
        }
      })
    })

    describe('sponsorship limit criterion', () => {
      it('should pass when within free tier limit (1)', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'free',
          currentActiveSponsorships: 0,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Sponsorship Limit')
          expect(criterion?.passed).toBe(true)
          expect(result.value.sponsorshipLimitRemaining).toBe(1)
        }
      })

      it('should fail when at free tier limit', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'free',
          currentActiveSponsorships: 1,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Maximum active sponsorships reached (1)')
          expect(result.value.requiredActions).toContain(
            'Upgrade subscription for more sponsorship slots'
          )
        }
      })

      it('should pass when within basic tier limit (3)', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'basic',
          currentActiveSponsorships: 2,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Sponsorship Limit')
          expect(criterion?.passed).toBe(true)
          expect(result.value.sponsorshipLimitRemaining).toBe(1)
        }
      })

      it('should pass when within pro tier limit (10)', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'pro',
          currentActiveSponsorships: 9,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Sponsorship Limit')
          expect(criterion?.passed).toBe(true)
          expect(result.value.sponsorshipLimitRemaining).toBe(1)
        }
      })

      it('should pass when within enterprise tier limit (50)', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'enterprise',
          currentActiveSponsorships: 49,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Sponsorship Limit')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when at enterprise tier limit', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'enterprise',
          currentActiveSponsorships: 50,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Maximum active sponsorships reached (50)')
        }
      })
    })

    describe('trust score criterion', () => {
      it('should pass when trust score meets minimum (50)', () => {
        const context = createBaseContext({ sponsorTrustScore: 50 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Trust Score')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should pass when trust score is high', () => {
        const context = createBaseContext({ sponsorTrustScore: 100 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Trust Score')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should fail when trust score is below minimum', () => {
        const context = createBaseContext({ sponsorTrustScore: 49 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Trust score 49 is below minimum 50')
          expect(result.value.requiredActions).toContain(
            'Improve trust score through verified activities'
          )
        }
      })

      it('should fail when trust score is zero', () => {
        const context = createBaseContext({ sponsorTrustScore: 0 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toContain('Trust score 0 is below minimum 50')
        }
      })
    })

    describe('bank account verification criterion (optional)', () => {
      it('should pass with warning when bank account is not verified', () => {
        const context = createBaseContext({ hasBankAccountVerified: false })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true) // Still eligible (not required)
          const criterion = result.value.criteria.find((c) => c.name === 'Bank Account Verified')
          expect(criterion?.passed).toBe(false)
          expect(criterion?.required).toBe(false)
          expect(result.value.warnings).toContain(
            'Verified bank account is recommended for sponsorship'
          )
        }
      })

      it('should pass without warning when bank account is verified', () => {
        const context = createBaseContext({ hasBankAccountVerified: true })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Bank Account Verified')
          expect(criterion?.passed).toBe(true)
          expect(result.value.warnings).not.toContain(
            'Verified bank account is recommended for sponsorship'
          )
        }
      })
    })

    describe('student existing sponsor check', () => {
      it('should add warning when student already has a sponsor', () => {
        const context = createBaseContext({ studentHasExistingSponsor: true })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(true) // Still eligible
          expect(result.value.warnings).toContain(
            'Student already has an active sponsor - will become secondary sponsor'
          )
          const criterion = result.value.criteria.find((c) => c.name === 'Student Available')
          expect(criterion?.passed).toBe(false)
          expect(criterion?.required).toBe(false)
        }
      })

      it('should not add warning when student has no sponsor', () => {
        const context = createBaseContext({ studentHasExistingSponsor: false })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings).not.toContain(
            'Student already has an active sponsor - will become secondary sponsor'
          )
        }
      })
    })

    describe('declined sponsorship ratio check', () => {
      it('should not check ratio when under minimum threshold (3)', () => {
        const context = createBaseContext({
          totalCompletedSponsorships: 1,
          declinedSponsorships: 1,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Acceptance Rate')
          expect(criterion).toBeUndefined() // Not checked
        }
      })

      it('should pass when acceptance rate is above 50%', () => {
        const context = createBaseContext({
          totalCompletedSponsorships: 3,
          declinedSponsorships: 1,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const criterion = result.value.criteria.find((c) => c.name === 'Acceptance Rate')
          expect(criterion?.passed).toBe(true)
        }
      })

      it('should add warning when acceptance rate is below 50%', () => {
        const context = createBaseContext({
          totalCompletedSponsorships: 1,
          declinedSponsorships: 2,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Still eligible since not required
          expect(result.value.isEligible).toBe(true)
          expect(result.value.warnings).toContain(
            'High rate of declined sponsorships may indicate issues'
          )
        }
      })

      it('should pass when exactly at 50% acceptance rate', () => {
        const context = createBaseContext({
          totalCompletedSponsorships: 2,
          declinedSponsorships: 2,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // 50% declined is not acceptable (must be < 50%)
          expect(result.value.warnings).toContain(
            'High rate of declined sponsorships may indicate issues'
          )
        }
      })
    })

    describe('relationship type risk check', () => {
      it('should add warning for friend relationship', () => {
        const context = createBaseContext({ relationshipType: 'friend' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings).toContain(
            '"friend" relationship may require additional documentation'
          )
        }
      })

      it('should add warning for other relationship', () => {
        const context = createBaseContext({ relationshipType: 'other' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings).toContain(
            '"other" relationship may require additional documentation'
          )
        }
      })

      it('should not add warning for parent relationship', () => {
        const context = createBaseContext({ relationshipType: 'parent' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const hasRelationshipWarning = result.value.warnings.some((w) =>
            w.includes('relationship may require')
          )
          expect(hasRelationshipWarning).toBe(false)
        }
      })

      it('should not add warning for guardian relationship', () => {
        const context = createBaseContext({ relationshipType: 'guardian' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const hasRelationshipWarning = result.value.warnings.some((w) =>
            w.includes('relationship may require')
          )
          expect(hasRelationshipWarning).toBe(false)
        }
      })

      it('should not add warning for employer relationship', () => {
        const context = createBaseContext({ relationshipType: 'employer' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const hasRelationshipWarning = result.value.warnings.some((w) =>
            w.includes('relationship may require')
          )
          expect(hasRelationshipWarning).toBe(false)
        }
      })
    })

    describe('cross-border sponsorship check', () => {
      it('should add warning for cross-border sponsorship', () => {
        const context = createBaseContext({
          sameCountry: false,
          sponsorCountry: 'US',
          studentCountry: 'NG',
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings).toContain(
            'Cross-border sponsorship may require additional documentation'
          )
        }
      })

      it('should not add warning for same country sponsorship', () => {
        const context = createBaseContext({
          sameCountry: true,
          sponsorCountry: 'NG',
          studentCountry: 'NG',
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.warnings).not.toContain(
            'Cross-border sponsorship may require additional documentation'
          )
        }
      })
    })

    describe('risk level calculation', () => {
      it('should return low risk for ideal sponsor', () => {
        const context = createBaseContext({
          sponsorTrustScore: 90,
          sponsorAccountAgeDays: 365,
          relationshipType: 'parent',
          sameCountry: true,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskLevel).toBe('low')
        }
      })

      it('should return medium risk for moderately risky sponsor', () => {
        const context = createBaseContext({
          sponsorTrustScore: 65, // Low but above 50
          sponsorAccountAgeDays: 20, // New account (< 30)
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskLevel).toBe('medium')
        }
      })

      it('should return high risk for risky sponsor', () => {
        const context = createBaseContext({
          sponsorTrustScore: 55, // Low trust
          sponsorAccountAgeDays: 10, // New account
          relationshipType: 'friend', // High risk relationship
          sameCountry: false, // Cross-border
          hasBankAccountVerified: false, // Not verified
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskLevel).toBe('high')
        }
      })

      it('should increase risk for high-risk relationship', () => {
        const context = createBaseContext({
          relationshipType: 'other',
          sponsorTrustScore: 60,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(['medium', 'high']).toContain(result.value.riskLevel)
        }
      })
    })

    describe('recommendations', () => {
      it('should recommend completing verification steps when not eligible', () => {
        const context = createBaseContext({ sponsorKYCStatus: 'pending' })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Complete all required verification steps to become eligible'
          )
        }
      })

      it('should recommend linking bank account when not verified', () => {
        const context = createBaseContext({ hasBankAccountVerified: false })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Link and verify a bank account for smoother attestations'
          )
        }
      })

      it('should recommend improving trust score when below 80', () => {
        const context = createBaseContext({ sponsorTrustScore: 75 })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Improve trust score by completing more successful sponsorships'
          )
        }
      })

      it('should recommend upgrading subscription when near limit', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'basic',
          currentActiveSponsorships: 2, // At limit - 1
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Consider upgrading subscription for additional sponsorship slots'
          )
        }
      })

      it('should recommend additional documentation when warnings exist and eligible', () => {
        const context = createBaseContext({
          sameCountry: false,
          sponsorCountry: 'US',
          studentCountry: 'NG',
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations).toContain(
            'Prepare additional documentation for faster approval'
          )
        }
      })

      it('should limit recommendations to 3', () => {
        const context = createBaseContext({
          hasBankAccountVerified: false,
          sponsorTrustScore: 60,
          sameCountry: false,
          currentActiveSponsorships: 2,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendations.length).toBeLessThanOrEqual(3)
        }
      })
    })

    describe('multiple blocking reasons', () => {
      it('should report multiple blocking reasons', () => {
        const context = createBaseContext({
          sponsorAccountStatus: 'suspended',
          sponsorKYCStatus: 'pending',
          sponsorIdentityVerified: false,
          sponsorAccountAgeDays: 3,
          sponsorTrustScore: 30,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons.length).toBeGreaterThanOrEqual(4)
          expect(result.value.reason).toContain('issues')
        }
      })

      it('should report single blocking reason correctly', () => {
        const context = createBaseContext({
          sponsorKYCStatus: 'pending',
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isEligible).toBe(false)
          expect(result.value.blockingReasons).toHaveLength(1)
          expect(result.value.reason).toContain('Sponsorship not eligible:')
        }
      })
    })

    describe('sponsorship limit remaining', () => {
      it('should calculate remaining slots correctly', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'pro',
          currentActiveSponsorships: 7,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.sponsorshipLimitRemaining).toBe(3) // 10 - 7
        }
      })

      it('should return 0 remaining when at limit', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'free',
          currentActiveSponsorships: 1,
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.sponsorshipLimitRemaining).toBe(0)
        }
      })

      it('should return 0 remaining when over limit (edge case)', () => {
        const context = createBaseContext({
          sponsorSubscriptionTier: 'free',
          currentActiveSponsorships: 5, // Over free tier limit
        })
        const result = SponsorshipEligibilityPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.sponsorshipLimitRemaining).toBe(0)
        }
      })
    })
  })

  describe('getSponsorshipLimits', () => {
    it('should return sponsorship limits', () => {
      const limits = SponsorshipEligibilityPolicy.getSponsorshipLimits()

      expect(limits.free).toBe(1)
      expect(limits.basic).toBe(3)
      expect(limits.pro).toBe(10)
      expect(limits.enterprise).toBe(50)
    })

    it('should return a copy of limits (not mutating original)', () => {
      const limits = SponsorshipEligibilityPolicy.getSponsorshipLimits()
      limits.free = 999

      const freshLimits = SponsorshipEligibilityPolicy.getSponsorshipLimits()
      expect(freshLimits.free).toBe(1)
    })
  })

  describe('getEligibilityThresholds', () => {
    it('should return eligibility thresholds', () => {
      const thresholds = SponsorshipEligibilityPolicy.getEligibilityThresholds()

      expect(thresholds.minimumAccountAgeDays).toBe(7)
      expect(thresholds.minimumTrustScore).toBe(50)
      expect(thresholds.maximumDeclinedRatio).toBe(0.5)
      expect(thresholds.minimumDeclinedForRatioCheck).toBe(3)
    })

    it('should return a copy of thresholds (not mutating original)', () => {
      const thresholds = SponsorshipEligibilityPolicy.getEligibilityThresholds()
      // @ts-expect-error - Testing mutation protection
      thresholds.minimumAccountAgeDays = 999

      const freshThresholds = SponsorshipEligibilityPolicy.getEligibilityThresholds()
      expect(freshThresholds.minimumAccountAgeDays).toBe(7)
    })
  })

  describe('criteria details', () => {
    it('should include actual and required values in criteria', () => {
      const context = createBaseContext({
        sponsorAccountAgeDays: 10,
        sponsorTrustScore: 75,
      })
      const result = SponsorshipEligibilityPolicy.evaluate(context)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const accountAgeCriterion = result.value.criteria.find((c) => c.name === 'Account Age')
        expect(accountAgeCriterion?.actualValue).toBe('10 days')
        expect(accountAgeCriterion?.requiredValue).toBe('>= 7 days')

        const trustScoreCriterion = result.value.criteria.find((c) => c.name === 'Trust Score')
        expect(trustScoreCriterion?.actualValue).toBe(75)
        expect(trustScoreCriterion?.requiredValue).toBe('>= 50')
      }
    })

    it('should mark required criteria correctly', () => {
      const context = createBaseContext()
      const result = SponsorshipEligibilityPolicy.evaluate(context)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const requiredCriteria = result.value.criteria.filter((c) => c.required)
        const requiredNames = requiredCriteria.map((c) => c.name)

        expect(requiredNames).toContain('Sponsor Account Active')
        expect(requiredNames).toContain('Student Account Eligible')
        expect(requiredNames).toContain('KYC Verified')
        expect(requiredNames).toContain('Identity Verified')
        expect(requiredNames).toContain('Account Age')
        expect(requiredNames).toContain('Sponsorship Limit')
        expect(requiredNames).toContain('Trust Score')
      }
    })

    it('should mark optional criteria correctly', () => {
      const context = createBaseContext({ hasBankAccountVerified: false })
      const result = SponsorshipEligibilityPolicy.evaluate(context)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const bankCriterion = result.value.criteria.find((c) => c.name === 'Bank Account Verified')
        expect(bankCriterion?.required).toBe(false)
      }
    })
  })
})
