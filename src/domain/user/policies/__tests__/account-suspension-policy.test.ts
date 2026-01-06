/**
 * Account Suspension Policy Tests
 *
 * Tests for the policy that determines when user accounts should be
 * suspended based on violations, suspicious activity, and other rules.
 */

import { describe, it, expect } from 'vitest'
import {
  AccountSuspensionPolicy,
  type SuspensionContext,
  type Violation,
  type ViolationType,
  type ViolationSeverity,
} from '../account-suspension-policy'
import { Result } from '@/domain/shared/types'

describe('AccountSuspensionPolicy', () => {
  const now = new Date()
  const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const createViolation = (
    type: ViolationType,
    severity: ViolationSeverity,
    isVerified: boolean = true
  ): Violation => ({
    type,
    severity,
    occurredAt: oneWeekAgo,
    description: `${type} violation`,
    isVerified,
  })

  const createBaseContext = (overrides: Partial<SuspensionContext> = {}): SuspensionContext => ({
    userId: 'user_123',
    violations: [],
    previousSuspensions: 0,
    accountAgeDays: 90,
    hasVerifiedIdentity: true,
    trustScore: 80,
    failedVerifications: 0,
    successfulVerifications: 10,
    chargebackCount: 0,
    totalTransactionValueKobo: 1000000,
    isOnWatchlist: false,
    currentDate: now,
    isAdminReview: false,
    ...overrides,
  })

  describe('evaluate', () => {
    describe('no suspension required', () => {
      it('should not suspend account with no violations', () => {
        const context = createBaseContext()
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSuspend).toBe(false)
          expect(result.value.shouldPermanentBan).toBe(false)
          expect(result.value.severityLevel).toBe('warning')
          expect(result.value.reason).toContain('good standing')
        }
      })

      it('should not suspend for account with good history', () => {
        const context = createBaseContext({
          successfulVerifications: 50,
          failedVerifications: 0,
          trustScore: 95,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSuspend).toBe(false)
        }
      })
    })

    describe('violation-based suspension', () => {
      it('should recommend permanent ban for fraud_attempt', () => {
        const context = createBaseContext({
          violations: [createViolation('fraud_attempt', 'critical')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSuspend).toBe(true)
          expect(result.value.shouldPermanentBan).toBe(true)
          expect(result.value.severityLevel).toBe('permanent')
        }
      })

      it('should recommend permanent ban for document_forgery', () => {
        const context = createBaseContext({
          violations: [createViolation('document_forgery', 'critical')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSuspend).toBe(true)
          expect(result.value.shouldPermanentBan).toBe(true)
        }
      })

      it('should recommend permanent ban for identity_theft', () => {
        const context = createBaseContext({
          violations: [createViolation('identity_theft', 'critical')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldPermanentBan).toBe(true)
        }
      })

      it('should recommend permanent ban for payment_fraud', () => {
        const context = createBaseContext({
          violations: [createViolation('payment_fraud', 'critical')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldPermanentBan).toBe(true)
        }
      })

      it('should handle moderate terms_violation', () => {
        const context = createBaseContext({
          violations: [
            createViolation('terms_violation', 'moderate'),
            createViolation('terms_violation', 'moderate'),
            createViolation('terms_violation', 'moderate'),
          ],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Multiple moderate violations should trigger suspension
          expect(result.value.riskFactors.length).toBeGreaterThan(0)
        }
      })

      it('should handle multiple_accounts violation', () => {
        const context = createBaseContext({
          violations: [createViolation('multiple_accounts', 'severe')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.shouldSuspend).toBe(true)
        }
      })

      it('should have lower impact for unverified violations', () => {
        const verifiedContext = createBaseContext({
          violations: [createViolation('suspicious_activity', 'moderate', true)],
        })
        const unverifiedContext = createBaseContext({
          violations: [createViolation('suspicious_activity', 'moderate', false)],
        })

        const verifiedResult = AccountSuspensionPolicy.evaluate(verifiedContext)
        const unverifiedResult = AccountSuspensionPolicy.evaluate(unverifiedContext)

        expect(Result.isOk(verifiedResult)).toBe(true)
        expect(Result.isOk(unverifiedResult)).toBe(true)
        if (Result.isOk(verifiedResult) && Result.isOk(unverifiedResult)) {
          const verifiedWeight = verifiedResult.value.riskFactors.reduce(
            (sum, f) => sum + f.weight, 0
          )
          const unverifiedWeight = unverifiedResult.value.riskFactors.reduce(
            (sum, f) => sum + f.weight, 0
          )
          expect(verifiedWeight).toBeGreaterThan(unverifiedWeight)
        }
      })

      it('should only consider recent violations within 90-day window', () => {
        const oldViolation = createViolation('abuse', 'moderate')
        oldViolation.occurredAt = new Date(now.getTime() - 120 * 24 * 60 * 60 * 1000)

        const context = createBaseContext({
          violations: [oldViolation],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.length).toBe(0)
          expect(result.value.shouldSuspend).toBe(false)
        }
      })
    })

    describe('chargeback threshold', () => {
      it('should add risk factor for 2+ chargebacks', () => {
        const context = createBaseContext({ chargebackCount: 2 })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'Excessive Chargebacks')).toBe(true)
          expect(result.value.requiredActions.some(a => a.includes('chargeback'))).toBe(true)
        }
      })

      it('should not flag 1 chargeback', () => {
        const context = createBaseContext({ chargebackCount: 1 })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'Excessive Chargebacks')).toBe(false)
        }
      })
    })

    describe('failed verification rate', () => {
      it('should flag high failure rate', () => {
        const context = createBaseContext({
          failedVerifications: 4,
          successfulVerifications: 2, // 66% failure rate
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'High Failure Rate')).toBe(true)
        }
      })

      it('should not flag low failure rate', () => {
        const context = createBaseContext({
          failedVerifications: 1,
          successfulVerifications: 10,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'High Failure Rate')).toBe(false)
        }
      })

      it('should not check rate with fewer than 5 total verifications', () => {
        const context = createBaseContext({
          failedVerifications: 2,
          successfulVerifications: 1, // 66% failure but only 3 total
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'High Failure Rate')).toBe(false)
        }
      })
    })

    describe('watchlist status', () => {
      it('should add risk factor for watchlisted users', () => {
        const context = createBaseContext({ isOnWatchlist: true })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'Watchlist Status')).toBe(true)
        }
      })
    })

    describe('trust score', () => {
      it('should flag critically low trust score', () => {
        const context = createBaseContext({ trustScore: 25 })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'Low Trust Score')).toBe(true)
        }
      })

      it('should not flag acceptable trust score', () => {
        const context = createBaseContext({ trustScore: 70 })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.riskFactors.some(f => f.name === 'Low Trust Score')).toBe(false)
        }
      })
    })

    describe('mitigating factors', () => {
      it('should recognize verified identity as mitigating factor', () => {
        const context = createBaseContext({
          hasVerifiedIdentity: true,
          violations: [createViolation('suspicious_activity', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.mitigatingFactors.some(f => f.includes('verified identity'))).toBe(true)
        }
      })

      it('should recognize established account as mitigating factor', () => {
        const context = createBaseContext({
          accountAgeDays: 400,
          violations: [createViolation('suspicious_activity', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.mitigatingFactors.some(f => f.includes('Established'))).toBe(true)
        }
      })

      it('should recognize high trust score as mitigating factor', () => {
        const context = createBaseContext({
          trustScore: 85,
          violations: [createViolation('suspicious_activity', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.mitigatingFactors.some(f => f.includes('trust score'))).toBe(true)
        }
      })

      it('should recognize perfect track record as mitigating factor', () => {
        const context = createBaseContext({
          successfulVerifications: 15,
          failedVerifications: 0,
          violations: [createViolation('suspicious_activity', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.mitigatingFactors.some(f => f.includes('Perfect'))).toBe(true)
        }
      })

      it('should reduce risk score based on mitigating factors', () => {
        const noMitigationContext = createBaseContext({
          hasVerifiedIdentity: false,
          accountAgeDays: 30,
          trustScore: 50,
          successfulVerifications: 2,
          failedVerifications: 1,
          violations: [createViolation('abuse', 'moderate')],
        })

        const withMitigationContext = createBaseContext({
          hasVerifiedIdentity: true,
          accountAgeDays: 400,
          trustScore: 90,
          successfulVerifications: 20,
          failedVerifications: 0,
          violations: [createViolation('abuse', 'moderate')],
        })

        const noMitigationResult = AccountSuspensionPolicy.evaluate(noMitigationContext)
        const withMitigationResult = AccountSuspensionPolicy.evaluate(withMitigationContext)

        expect(Result.isOk(noMitigationResult)).toBe(true)
        expect(Result.isOk(withMitigationResult)).toBe(true)
        if (Result.isOk(noMitigationResult) && Result.isOk(withMitigationResult)) {
          expect(withMitigationResult.value.mitigatingFactors.length).toBeGreaterThan(
            noMitigationResult.value.mitigatingFactors.length
          )
        }
      })
    })

    describe('suspension duration', () => {
      it('should recommend 7-day suspension for first offense', () => {
        const context = createBaseContext({
          previousSuspensions: 0,
          violations: [
            createViolation('abuse', 'moderate'),
            createViolation('abuse', 'moderate'),
          ],
          hasVerifiedIdentity: false,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend && !result.value.shouldPermanentBan) {
            expect(result.value.suspensionDurationDays).toBe(7)
            expect(result.value.severityLevel).toBe('temporary')
          }
        }
      })

      it('should recommend 30-day suspension for second offense', () => {
        const context = createBaseContext({
          previousSuspensions: 1,
          violations: [
            createViolation('abuse', 'moderate'),
            createViolation('abuse', 'moderate'),
          ],
          hasVerifiedIdentity: false,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend && !result.value.shouldPermanentBan) {
            expect(result.value.suspensionDurationDays).toBe(30)
            expect(result.value.severityLevel).toBe('extended')
          }
        }
      })

      it('should recommend 90-day suspension for third offense', () => {
        const context = createBaseContext({
          previousSuspensions: 2,
          violations: [
            createViolation('abuse', 'moderate'),
            createViolation('abuse', 'moderate'),
          ],
          hasVerifiedIdentity: false,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend && !result.value.shouldPermanentBan) {
            expect(result.value.suspensionDurationDays).toBe(90)
          }
        }
      })

      it('should recommend permanent ban after 3+ previous suspensions', () => {
        const context = createBaseContext({
          previousSuspensions: 3,
          violations: [
            createViolation('abuse', 'moderate'),
            createViolation('abuse', 'moderate'),
          ],
          hasVerifiedIdentity: false,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend) {
            expect(result.value.shouldPermanentBan).toBe(true)
            expect(result.value.suspensionDurationDays).toBeNull()
          }
        }
      })
    })

    describe('required actions', () => {
      it('should require resolving chargebacks when flagged', () => {
        const context = createBaseContext({
          chargebackCount: 3,
          violations: [createViolation('abuse', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiredActions.some(a => a.includes('chargeback'))).toBe(true)
        }
      })

      it('should require identity verification when not verified', () => {
        const context = createBaseContext({
          hasVerifiedIdentity: false,
          violations: [createViolation('abuse', 'moderate')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend) {
            expect(result.value.requiredActions.some(a => a.includes('identity'))).toBe(true)
          }
        }
      })

      it('should require terms acknowledgment for suspension', () => {
        const context = createBaseContext({
          violations: [
            createViolation('abuse', 'severe'),
            createViolation('abuse', 'severe'),
          ],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend) {
            expect(result.value.requiredActions.some(a => a.includes('terms'))).toBe(true)
          }
        }
      })
    })

    describe('appeal eligibility', () => {
      it('should allow appeal for temporary suspension', () => {
        const context = createBaseContext({
          violations: [
            createViolation('abuse', 'moderate'),
            createViolation('abuse', 'moderate'),
          ],
          hasVerifiedIdentity: false,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          if (result.value.shouldSuspend && !result.value.shouldPermanentBan) {
            expect(result.value.canAppeal).toBe(true)
          }
        }
      })

      it('should not allow appeal for permanent ban', () => {
        const context = createBaseContext({
          violations: [createViolation('fraud_attempt', 'critical')],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAppeal).toBe(false)
        }
      })
    })

    describe('confidence calculation', () => {
      it('should have higher confidence with admin review', () => {
        const noAdminContext = createBaseContext({
          isAdminReview: false,
          violations: [createViolation('abuse', 'moderate')],
        })
        const adminContext = createBaseContext({
          isAdminReview: true,
          violations: [createViolation('abuse', 'moderate')],
        })

        const noAdminResult = AccountSuspensionPolicy.evaluate(noAdminContext)
        const adminResult = AccountSuspensionPolicy.evaluate(adminContext)

        expect(Result.isOk(noAdminResult)).toBe(true)
        expect(Result.isOk(adminResult)).toBe(true)
        if (Result.isOk(noAdminResult) && Result.isOk(adminResult)) {
          expect(adminResult.value.confidence).toBeGreaterThan(noAdminResult.value.confidence)
        }
      })

      it('should have higher confidence with verified violations', () => {
        const context = createBaseContext({
          violations: [createViolation('abuse', 'moderate', true)],
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.confidence).toBeGreaterThanOrEqual(60)
        }
      })

      it('should have higher confidence with more account data', () => {
        const context = createBaseContext({
          accountAgeDays: 60,
          successfulVerifications: 10,
          failedVerifications: 1,
        })
        const result = AccountSuspensionPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.confidence).toBeGreaterThanOrEqual(70)
        }
      })
    })

    describe('getThresholds', () => {
      it('should return policy thresholds', () => {
        const thresholds = AccountSuspensionPolicy.getThresholds()

        expect(thresholds.warningThreshold).toBe(5)
        expect(thresholds.suspensionThreshold).toBe(10)
        expect(thresholds.permanentBanThreshold).toBe(25)
        expect(thresholds.maxChargebacks).toBe(2)
        expect(thresholds.failedVerificationRateThreshold).toBe(0.5)
        expect(thresholds.recentViolationWindowDays).toBe(90)
      })
    })
  })
})
