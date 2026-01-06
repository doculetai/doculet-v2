/**
 * Verification Specification Tests
 *
 * Comprehensive tests for verification-related specifications:
 * - VerificationPendingSpec
 * - VerificationExpiredSpec
 * - VerificationHighRiskSpec
 * - Specification composition
 */

import { describe, it, expect } from 'vitest'
import type { Verification } from '../../aggregates/verification'
import type { FraudSignal } from '../../entities/fraud-signal'

import {
  VerificationPendingSpec,
  VerificationJustStartedSpec,
  VerificationInProgressSpec,
  VerificationNeedsHumanReviewSpec,
  FullTierVerificationPendingSpec,
} from '../verification-pending.spec'
import {
  VerificationExpiredSpec,
  VerificationExpiringSoonSpec,
  VerificationExpiringNextWeekSpec,
  VerificationExpiringNextMonthSpec,
  VerificationExpiringNextQuarterSpec,
  VerificationExpiringOrExpiredSpec,
  VerificationValidSpec,
} from '../verification-expired.spec'
import {
  VerificationHighRiskSpec,
  VerificationCriticalRiskSpec,
  VerificationWithFraudSignalsSpec,
  VerificationLowTrustScoreSpec,
  VerificationRequiresEscalationSpec,
  VerificationLowRiskSpec,
} from '../verification-high-risk.spec'

// ============================================================================
// Mock Verification Factory
// ============================================================================

type VerificationStatusType = 'pending' | 'in_progress' | 'ai_complete' | 'bank_complete' | 'identity_complete' | 'verified' | 'rejected' | 'expired' | 'cancelled'
type RiskLevelType = 'low' | 'medium' | 'high' | 'critical'
type VerificationTierType = 'ai_only' | 'bank_confirmed' | 'full'

interface MockVerificationData {
  id?: string
  documentId?: string
  userId?: string
  tier?: VerificationTierType
  status?: VerificationStatusType
  trustScore?: number | null
  riskLevel?: RiskLevelType
  fraudSignals?: MockFraudSignal[]
  expiresAt?: Date | null
  requiresManualReview?: boolean
  hasCompletedRequiredSteps?: boolean
}

interface MockFraudSignal {
  signalType: string
  severity: RiskLevelType
  description: string
}

function createMockVerification(data: MockVerificationData = {}): Verification {
  const statusValue = data.status ?? 'pending'

  const mockStatus = {
    value: statusValue,
    isPending: () => statusValue === 'pending',
    isInProgress: () => statusValue === 'in_progress',
    isSuccessful: () => statusValue === 'verified',
    isFailed: () => statusValue === 'rejected',
    isRejected: () => statusValue === 'rejected',
    isFinal: () => ['verified', 'rejected', 'expired', 'cancelled'].includes(statusValue),
    isActive: () => !['verified', 'rejected', 'expired', 'cancelled'].includes(statusValue),
    canTransitionTo: (newStatus: { value: string }) => {
      // Simplified transition logic
      if (['verified', 'rejected', 'expired', 'cancelled'].includes(statusValue)) {
        return statusValue === 'verified' && newStatus.value === 'expired'
      }
      return true
    },
  }

  const tierValue = data.tier ?? 'ai_only'
  const mockTier = {
    value: tierValue,
    requiresBankVerification: () => ['bank_confirmed', 'full'].includes(tierValue),
    requiresIdentityVerification: () => tierValue === 'full',
  }

  const riskLevelValue = data.riskLevel ?? 'low'
  const mockRiskLevel = {
    value: riskLevelValue,
    severity: riskLevelValue === 'low' ? 1 : riskLevelValue === 'medium' ? 2 : riskLevelValue === 'high' ? 3 : 4,
    requiresManualReview: () => ['high', 'critical'].includes(riskLevelValue),
    isDangerous: () => ['high', 'critical'].includes(riskLevelValue),
  }

  const mockTrustScore = data.trustScore !== null && data.trustScore !== undefined
    ? {
        value: data.trustScore,
        confidenceLevel: data.trustScore >= 80 ? 'high' : data.trustScore >= 50 ? 'medium' : 'low',
      }
    : null

  const mockFraudSignals: FraudSignal[] = (data.fraudSignals ?? []).map((signal) => ({
    signalType: signal.signalType,
    description: signal.description,
    severity: {
      value: signal.severity,
      severity: signal.severity === 'low' ? 1 : signal.severity === 'medium' ? 2 : signal.severity === 'high' ? 3 : 4,
      isDangerous: () => ['high', 'critical'].includes(signal.severity),
    },
  } as unknown as FraudSignal))

  return {
    id: { value: data.id ?? 'test-verification-id' },
    documentId: { value: data.documentId ?? 'test-document-id' },
    userId: { value: data.userId ?? 'test-user-id' },
    tier: mockTier,
    status: mockStatus,
    trustScore: mockTrustScore,
    riskLevel: mockRiskLevel,
    fraudSignals: mockFraudSignals,
    expiresAt: data.expiresAt ?? null,
    requiresManualReview: () => data.requiresManualReview ?? (riskLevelValue === 'high' || riskLevelValue === 'critical'),
    hasCompletedRequiredSteps: () => data.hasCompletedRequiredSteps ?? false,
  } as unknown as Verification
}

// ============================================================================
// VerificationPendingSpec Tests
// ============================================================================

describe('VerificationPendingSpec', () => {
  describe('default configuration', () => {
    it('should return true for pending verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'pending' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for in_progress verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'in_progress' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for ai_complete verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'ai_complete' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for bank_complete verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'bank_complete' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for identity_complete verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'identity_complete' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return false for verified verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'verified' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for rejected verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'rejected' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for expired verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'expired' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for cancelled verification', () => {
      const spec = new VerificationPendingSpec()
      const verification = createMockVerification({ status: 'cancelled' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('custom configuration', () => {
    it('should exclude pending status when configured', () => {
      const spec = new VerificationPendingSpec({ includePending: false })
      const verification = createMockVerification({ status: 'pending' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should exclude in_progress status when configured', () => {
      const spec = new VerificationPendingSpec({ includeInProgress: false })
      const verification = createMockVerification({ status: 'in_progress' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should exclude partially complete statuses when configured', () => {
      const spec = new VerificationPendingSpec({ includePartiallyComplete: false })

      expect(spec.isSatisfiedBy(createMockVerification({ status: 'ai_complete' }))).toBe(false)
      expect(spec.isSatisfiedBy(createMockVerification({ status: 'bank_complete' }))).toBe(false)
      expect(spec.isSatisfiedBy(createMockVerification({ status: 'identity_complete' }))).toBe(false)
    })

    describe('tier filter', () => {
      it('should filter by tier when configured', () => {
        const spec = new VerificationPendingSpec({ tiers: ['full'] })

        const fullTierVerification = createMockVerification({
          status: 'pending',
          tier: 'full',
        })
        const aiOnlyVerification = createMockVerification({
          status: 'pending',
          tier: 'ai_only',
        })

        expect(spec.isSatisfiedBy(fullTierVerification)).toBe(true)
        expect(spec.isSatisfiedBy(aiOnlyVerification)).toBe(false)
      })

      it('should accept multiple tiers', () => {
        const spec = new VerificationPendingSpec({ tiers: ['ai_only', 'bank_confirmed'] })

        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'ai_only' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'bank_confirmed' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'full' }))).toBe(false)
      })
    })

    describe('manual review filter', () => {
      it('should filter for manual review when configured', () => {
        const spec = new VerificationPendingSpec({ onlyRequiringManualReview: true })

        const needsManualReview = createMockVerification({
          status: 'pending',
          requiresManualReview: true,
        })
        const noManualReview = createMockVerification({
          status: 'pending',
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(needsManualReview)).toBe(true)
        expect(spec.isSatisfiedBy(noManualReview)).toBe(false)
      })
    })
  })

  describe('convenience specifications', () => {
    describe('VerificationJustStartedSpec', () => {
      it('should match only pending verifications', () => {
        const spec = new VerificationJustStartedSpec()

        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'in_progress' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'ai_complete' }))).toBe(false)
      })
    })

    describe('VerificationInProgressSpec', () => {
      it('should match in_progress and partially complete verifications', () => {
        const spec = new VerificationInProgressSpec()

        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'in_progress' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'ai_complete' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'bank_complete' }))).toBe(true)
      })
    })

    describe('VerificationNeedsHumanReviewSpec', () => {
      it('should match pending verifications requiring manual review', () => {
        const spec = new VerificationNeedsHumanReviewSpec()

        const needsReview = createMockVerification({
          status: 'pending',
          requiresManualReview: true,
        })
        const noReview = createMockVerification({
          status: 'pending',
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(needsReview)).toBe(true)
        expect(spec.isSatisfiedBy(noReview)).toBe(false)
      })
    })

    describe('FullTierVerificationPendingSpec', () => {
      it('should match only full tier verifications', () => {
        const spec = new FullTierVerificationPendingSpec()

        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'full' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'ai_only' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', tier: 'bank_confirmed' }))).toBe(false)
      })
    })
  })

  describe('composition', () => {
    it('should work with not combinator', () => {
      const pendingSpec = new VerificationPendingSpec()
      const notPendingSpec = pendingSpec.not()

      expect(notPendingSpec.isSatisfiedBy(createMockVerification({ status: 'verified' }))).toBe(true)
      expect(notPendingSpec.isSatisfiedBy(createMockVerification({ status: 'pending' }))).toBe(false)
    })
  })
})

// ============================================================================
// VerificationExpiredSpec Tests
// ============================================================================

describe('VerificationExpiredSpec', () => {
  describe('basic expiration detection', () => {
    it('should return true for verification with expired status', () => {
      const spec = new VerificationExpiredSpec()
      const verification = createMockVerification({ status: 'expired' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for verified verification past expiration date', () => {
      const spec = new VerificationExpiredSpec()
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000) // Yesterday
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: pastDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return false for verified verification with future expiration', () => {
      const spec = new VerificationExpiredSpec()
      const futureDate = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year from now
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: futureDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for pending verification', () => {
      const spec = new VerificationExpiredSpec()
      const verification = createMockVerification({ status: 'pending' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for verified verification without expiration date', () => {
      const spec = new VerificationExpiredSpec()
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: null,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('custom reference date', () => {
    it('should use custom reference date for expiration check', () => {
      const referenceDate = new Date('2024-06-01')
      const spec = new VerificationExpiredSpec(referenceDate)

      const expiredBeforeRef = createMockVerification({
        status: 'verified',
        expiresAt: new Date('2024-05-15'), // Before reference
      })
      const validAtRef = createMockVerification({
        status: 'verified',
        expiresAt: new Date('2024-07-01'), // After reference
      })

      expect(spec.isSatisfiedBy(expiredBeforeRef)).toBe(true)
      expect(spec.isSatisfiedBy(validAtRef)).toBe(false)
    })
  })
})

describe('VerificationExpiringSoonSpec', () => {
  describe('basic expiration window detection', () => {
    it('should return true for verification expiring within threshold', () => {
      const spec = new VerificationExpiringSoonSpec(30)
      const soonDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000) // 15 days from now
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: soonDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return false for verification expiring outside threshold', () => {
      const spec = new VerificationExpiringSoonSpec(30)
      const laterDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) // 60 days from now
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: laterDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for already expired verification', () => {
      const spec = new VerificationExpiringSoonSpec(30)
      const pastDate = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000) // 5 days ago
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: pastDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for non-verified verification', () => {
      const spec = new VerificationExpiringSoonSpec(30)
      const verification = createMockVerification({ status: 'pending' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for verification without expiration date', () => {
      const spec = new VerificationExpiringSoonSpec(30)
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: null,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('edge cases', () => {
    it('should throw error for negative days', () => {
      expect(() => new VerificationExpiringSoonSpec(-1)).toThrow('Days must be a non-negative number')
    })

    it('should return correct cutoff date', () => {
      const referenceDate = new Date('2024-06-01T00:00:00.000Z')
      const spec = new VerificationExpiringSoonSpec(30, referenceDate)
      const cutoff = spec.getCutoffDate()

      expect(cutoff).toEqual(new Date('2024-07-01T00:00:00.000Z'))
    })

    it('should handle exactly at threshold boundary', () => {
      const referenceDate = new Date('2024-06-01T00:00:00.000Z')
      const spec = new VerificationExpiringSoonSpec(30, referenceDate)

      // Expiring exactly at cutoff (30 days)
      const atBoundary = createMockVerification({
        status: 'verified',
        expiresAt: new Date('2024-07-01T00:00:00.000Z'),
      })

      expect(spec.isSatisfiedBy(atBoundary)).toBe(true) // <= cutoff
    })
  })

  describe('convenience specifications', () => {
    describe('VerificationExpiringNextWeekSpec', () => {
      it('should use 7-day threshold', () => {
        const spec = new VerificationExpiringNextWeekSpec()

        const expiringInFiveDays = createMockVerification({
          status: 'verified',
          expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        })
        const expiringInTwentyDays = createMockVerification({
          status: 'verified',
          expiresAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(expiringInFiveDays)).toBe(true)
        expect(spec.isSatisfiedBy(expiringInTwentyDays)).toBe(false)
      })
    })

    describe('VerificationExpiringNextMonthSpec', () => {
      it('should use 30-day threshold', () => {
        const spec = new VerificationExpiringNextMonthSpec()

        const expiringInFifteenDays = createMockVerification({
          status: 'verified',
          expiresAt: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(expiringInFifteenDays)).toBe(true)
      })
    })

    describe('VerificationExpiringNextQuarterSpec', () => {
      it('should use 90-day threshold', () => {
        const spec = new VerificationExpiringNextQuarterSpec()

        const expiringInSixtyDays = createMockVerification({
          status: 'verified',
          expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
        })

        expect(spec.isSatisfiedBy(expiringInSixtyDays)).toBe(true)
      })
    })
  })

  describe('VerificationExpiringOrExpiredSpec', () => {
    it('should match expired verifications', () => {
      const spec = new VerificationExpiringOrExpiredSpec()
      const verification = createMockVerification({ status: 'expired' })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should match verifications expiring soon', () => {
      const spec = new VerificationExpiringOrExpiredSpec(30)
      const soonDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: soonDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should not match valid verifications', () => {
      const spec = new VerificationExpiringOrExpiredSpec(30)
      const laterDate = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: laterDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('VerificationValidSpec', () => {
    it('should match verified non-expired verifications', () => {
      const spec = new VerificationValidSpec()
      const futureDate = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000)
      const verification = createMockVerification({
        status: 'verified',
        expiresAt: futureDate,
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should not match expired verifications', () => {
      const spec = new VerificationValidSpec()
      const verification = createMockVerification({ status: 'expired' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should not match pending verifications', () => {
      const spec = new VerificationValidSpec()
      const verification = createMockVerification({ status: 'pending' })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('composition', () => {
    it('should work with not combinator for valid verifications', () => {
      const expiredSpec = new VerificationExpiredSpec()
      const notExpiredSpec = expiredSpec.not()

      const validVerification = createMockVerification({
        status: 'verified',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      })

      expect(notExpiredSpec.isSatisfiedBy(validVerification)).toBe(true)
    })
  })
})

// ============================================================================
// VerificationHighRiskSpec Tests
// ============================================================================

describe('VerificationHighRiskSpec', () => {
  describe('default configuration', () => {
    it('should return true for high risk verification', () => {
      const spec = new VerificationHighRiskSpec()
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return true for critical risk verification', () => {
      const spec = new VerificationHighRiskSpec()
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'critical',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should return false for medium risk verification by default', () => {
      const spec = new VerificationHighRiskSpec()
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'medium',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for low risk verification', () => {
      const spec = new VerificationHighRiskSpec()
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should return false for final status verifications by default', () => {
      const spec = new VerificationHighRiskSpec()
      const verification = createMockVerification({
        status: 'verified',
        riskLevel: 'high',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })
  })

  describe('custom configuration', () => {
    it('should include medium risk when configured', () => {
      const spec = new VerificationHighRiskSpec({ includeMediumRisk: true })
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'medium',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    it('should exclude high risk when configured', () => {
      const spec = new VerificationHighRiskSpec({ includeHighRisk: false })
      const verification = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(false)
    })

    it('should include final status verifications when onlyPending is false', () => {
      const spec = new VerificationHighRiskSpec({ onlyPending: false })
      const verification = createMockVerification({
        status: 'verified',
        riskLevel: 'high',
      })

      expect(spec.isSatisfiedBy(verification)).toBe(true)
    })

    describe('fraud signals threshold', () => {
      it('should match when fraud signal count exceeds threshold', () => {
        const spec = new VerificationHighRiskSpec({
          minFraudSignals: 2,
          includeHighRisk: false,
          includeCriticalRisk: false,
        })

        const twoSignals = createMockVerification({
          status: 'pending',
          riskLevel: 'low',
          fraudSignals: [
            { signalType: 'document_tampering', severity: 'medium', description: 'Issue 1' },
            { signalType: 'inconsistent_data', severity: 'medium', description: 'Issue 2' },
          ],
        })

        const oneSignal = createMockVerification({
          status: 'pending',
          riskLevel: 'low',
          fraudSignals: [
            { signalType: 'document_tampering', severity: 'medium', description: 'Issue 1' },
          ],
        })

        expect(spec.isSatisfiedBy(twoSignals)).toBe(true)
        expect(spec.isSatisfiedBy(oneSignal)).toBe(false)
      })
    })

    describe('trust score threshold', () => {
      it('should match when trust score is below threshold', () => {
        const spec = new VerificationHighRiskSpec({
          maxTrustScore: 50,
          includeHighRisk: false,
          includeCriticalRisk: false,
        })

        const lowTrustScore = createMockVerification({
          status: 'pending',
          riskLevel: 'low',
          trustScore: 40,
        })

        const highTrustScore = createMockVerification({
          status: 'pending',
          riskLevel: 'low',
          trustScore: 80,
        })

        expect(spec.isSatisfiedBy(lowTrustScore)).toBe(true)
        expect(spec.isSatisfiedBy(highTrustScore)).toBe(false)
      })

      it('should not match when trust score is null', () => {
        const spec = new VerificationHighRiskSpec({
          maxTrustScore: 50,
          includeHighRisk: false,
          includeCriticalRisk: false,
        })

        const noTrustScore = createMockVerification({
          status: 'pending',
          riskLevel: 'low',
          trustScore: null,
        })

        expect(spec.isSatisfiedBy(noTrustScore)).toBe(false)
      })
    })
  })

  describe('convenience specifications', () => {
    describe('VerificationCriticalRiskSpec', () => {
      it('should match only critical risk verifications', () => {
        const spec = new VerificationCriticalRiskSpec()

        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', riskLevel: 'critical' }))).toBe(true)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', riskLevel: 'high' }))).toBe(false)
        expect(spec.isSatisfiedBy(createMockVerification({ status: 'pending', riskLevel: 'medium' }))).toBe(false)
      })

      it('should include final status verifications', () => {
        const spec = new VerificationCriticalRiskSpec()
        const verification = createMockVerification({
          status: 'verified',
          riskLevel: 'critical',
        })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })
    })

    describe('VerificationWithFraudSignalsSpec', () => {
      it('should match verifications with any fraud signals by default', () => {
        const spec = new VerificationWithFraudSignalsSpec()

        const withSignals = createMockVerification({
          fraudSignals: [
            { signalType: 'document_tampering', severity: 'medium', description: 'Test' },
          ],
        })

        const withoutSignals = createMockVerification({
          fraudSignals: [],
        })

        expect(spec.isSatisfiedBy(withSignals)).toBe(true)
        expect(spec.isSatisfiedBy(withoutSignals)).toBe(false)
      })

      it('should require minimum number of signals when configured', () => {
        const spec = new VerificationWithFraudSignalsSpec(3)

        const twoSignals = createMockVerification({
          fraudSignals: [
            { signalType: 'signal1', severity: 'medium', description: 'Test 1' },
            { signalType: 'signal2', severity: 'medium', description: 'Test 2' },
          ],
        })

        const threeSignals = createMockVerification({
          fraudSignals: [
            { signalType: 'signal1', severity: 'medium', description: 'Test 1' },
            { signalType: 'signal2', severity: 'medium', description: 'Test 2' },
            { signalType: 'signal3', severity: 'medium', description: 'Test 3' },
          ],
        })

        expect(spec.isSatisfiedBy(twoSignals)).toBe(false)
        expect(spec.isSatisfiedBy(threeSignals)).toBe(true)
      })
    })

    describe('VerificationLowTrustScoreSpec', () => {
      it('should match verifications with low trust score', () => {
        const spec = new VerificationLowTrustScoreSpec() // Default threshold: 50

        const lowScore = createMockVerification({ trustScore: 30 })
        const highScore = createMockVerification({ trustScore: 80 })

        expect(spec.isSatisfiedBy(lowScore)).toBe(true)
        expect(spec.isSatisfiedBy(highScore)).toBe(false)
      })

      it('should use custom threshold', () => {
        const spec = new VerificationLowTrustScoreSpec(70)

        const scoreOf60 = createMockVerification({ trustScore: 60 })
        const scoreOf80 = createMockVerification({ trustScore: 80 })

        expect(spec.isSatisfiedBy(scoreOf60)).toBe(true)
        expect(spec.isSatisfiedBy(scoreOf80)).toBe(false)
      })

      it('should not match when trust score is null', () => {
        const spec = new VerificationLowTrustScoreSpec()
        const verification = createMockVerification({ trustScore: null })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })
    })

    describe('VerificationRequiresEscalationSpec', () => {
      it('should match verifications requiring manual review', () => {
        const spec = new VerificationRequiresEscalationSpec()
        const verification = createMockVerification({ requiresManualReview: true })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })

      it('should match verifications with critical risk', () => {
        const spec = new VerificationRequiresEscalationSpec()
        const verification = createMockVerification({
          riskLevel: 'critical',
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })

      it('should match verifications with 3+ fraud signals', () => {
        const spec = new VerificationRequiresEscalationSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          requiresManualReview: false,
          fraudSignals: [
            { signalType: 'signal1', severity: 'medium', description: 'Test 1' },
            { signalType: 'signal2', severity: 'medium', description: 'Test 2' },
            { signalType: 'signal3', severity: 'medium', description: 'Test 3' },
          ],
        })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })

      it('should match verifications with very low trust score (< 30)', () => {
        const spec = new VerificationRequiresEscalationSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          requiresManualReview: false,
          trustScore: 25,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })

      it('should not match low-risk verifications without escalation triggers', () => {
        const spec = new VerificationRequiresEscalationSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          requiresManualReview: false,
          trustScore: 80,
          fraudSignals: [],
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })
    })

    describe('VerificationLowRiskSpec', () => {
      it('should match low risk verifications with completed steps and no fraud signals', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          hasCompletedRequiredSteps: true,
          fraudSignals: [],
          trustScore: 80,
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(true)
      })

      it('should not match if required steps not complete', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          hasCompletedRequiredSteps: false,
          fraudSignals: [],
          trustScore: 80,
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })

      it('should not match if risk level is not low', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'medium',
          hasCompletedRequiredSteps: true,
          fraudSignals: [],
          trustScore: 80,
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })

      it('should not match if there are fraud signals', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          hasCompletedRequiredSteps: true,
          fraudSignals: [
            { signalType: 'signal', severity: 'low', description: 'Test' },
          ],
          trustScore: 80,
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })

      it('should not match if trust score is low', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          hasCompletedRequiredSteps: true,
          fraudSignals: [],
          trustScore: 50,
          requiresManualReview: false,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })

      it('should not match if manual review is required', () => {
        const spec = new VerificationLowRiskSpec()
        const verification = createMockVerification({
          riskLevel: 'low',
          hasCompletedRequiredSteps: true,
          fraudSignals: [],
          trustScore: 80,
          requiresManualReview: true,
        })

        expect(spec.isSatisfiedBy(verification)).toBe(false)
      })
    })
  })

  describe('composition', () => {
    it('should work with and combinator', () => {
      const highRiskSpec = new VerificationHighRiskSpec()
      const pendingSpec = new VerificationPendingSpec()
      const combinedSpec = highRiskSpec.and(pendingSpec)

      const highRiskPending = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })

      expect(combinedSpec.isSatisfiedBy(highRiskPending)).toBe(true)
    })

    it('should work with or combinator', () => {
      const highRiskSpec = new VerificationHighRiskSpec()
      const expiredSpec = new VerificationExpiredSpec()
      const combinedSpec = highRiskSpec.or(expiredSpec)

      const highRisk = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })
      const expired = createMockVerification({ status: 'expired' })
      const normal = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
      })

      expect(combinedSpec.isSatisfiedBy(highRisk)).toBe(true)
      expect(combinedSpec.isSatisfiedBy(expired)).toBe(true)
      expect(combinedSpec.isSatisfiedBy(normal)).toBe(false)
    })

    it('should work with not combinator', () => {
      const highRiskSpec = new VerificationHighRiskSpec()
      const lowRiskSpec = highRiskSpec.not()

      const lowRisk = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
      })

      expect(lowRiskSpec.isSatisfiedBy(lowRisk)).toBe(true)
    })
  })
})

// ============================================================================
// Complex Composition Tests
// ============================================================================

describe('Verification Specification Composition', () => {
  describe('complex business rules', () => {
    it('should identify verifications needing immediate attention: (pending AND high risk) OR expiring soon', () => {
      const pendingSpec = new VerificationPendingSpec()
      const highRiskSpec = new VerificationHighRiskSpec()
      const expiringSoonSpec = new VerificationExpiringSoonSpec(7)

      const needsAttentionSpec = pendingSpec.and(highRiskSpec).or(expiringSoonSpec)

      const pendingHighRisk = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })
      const expiringSoon = createMockVerification({
        status: 'verified',
        riskLevel: 'low',
        expiresAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      })
      const normalPending = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
      })

      expect(needsAttentionSpec.isSatisfiedBy(pendingHighRisk)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(expiringSoon)).toBe(true)
      expect(needsAttentionSpec.isSatisfiedBy(normalPending)).toBe(false)
    })

    it('should identify safe-to-auto-approve verifications: low risk AND complete AND NOT requiring manual review', () => {
      const lowRiskSpec = new VerificationLowRiskSpec()
      const escalationSpec = new VerificationRequiresEscalationSpec()

      const safeToApproveSpec = lowRiskSpec.and(escalationSpec.not())

      const safeVerification = createMockVerification({
        riskLevel: 'low',
        hasCompletedRequiredSteps: true,
        fraudSignals: [],
        trustScore: 85,
        requiresManualReview: false,
      })

      const needsReview = createMockVerification({
        riskLevel: 'low',
        hasCompletedRequiredSteps: true,
        fraudSignals: [],
        trustScore: 85,
        requiresManualReview: true,
      })

      expect(safeToApproveSpec.isSatisfiedBy(safeVerification)).toBe(true)
      expect(safeToApproveSpec.isSatisfiedBy(needsReview)).toBe(false)
    })

    it('should identify verifications for batch processing: pending AND NOT high risk AND ai_only tier', () => {
      const pendingSpec = new VerificationPendingSpec()
      const highRiskSpec = new VerificationHighRiskSpec()
      const aiOnlySpec = new VerificationPendingSpec({ tiers: ['ai_only'] })

      const batchProcessableSpec = pendingSpec
        .and(highRiskSpec.not())
        .and(aiOnlySpec)

      const batchable = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
        tier: 'ai_only',
      })

      const notBatchableHighRisk = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
        tier: 'ai_only',
      })

      const notBatchableFullTier = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
        tier: 'full',
      })

      expect(batchProcessableSpec.isSatisfiedBy(batchable)).toBe(true)
      expect(batchProcessableSpec.isSatisfiedBy(notBatchableHighRisk)).toBe(false)
      expect(batchProcessableSpec.isSatisfiedBy(notBatchableFullTier)).toBe(false)
    })
  })

  describe('priority queuing rules', () => {
    it('should categorize verifications by priority using multiple specs', () => {
      const criticalSpec = new VerificationCriticalRiskSpec()
      const highRiskPendingSpec = new VerificationHighRiskSpec({ includeCriticalRisk: false })
      const normalPendingSpec = new VerificationPendingSpec()
        .and(new VerificationHighRiskSpec().not())

      // Critical priority
      const critical = createMockVerification({
        status: 'pending',
        riskLevel: 'critical',
      })

      // High priority
      const highRisk = createMockVerification({
        status: 'pending',
        riskLevel: 'high',
      })

      // Normal priority
      const normal = createMockVerification({
        status: 'pending',
        riskLevel: 'low',
      })

      // Critical: only matches criticalSpec
      expect(criticalSpec.isSatisfiedBy(critical)).toBe(true)
      expect(highRiskPendingSpec.isSatisfiedBy(critical)).toBe(false)

      // High: matches highRiskPendingSpec, not criticalSpec
      expect(criticalSpec.isSatisfiedBy(highRisk)).toBe(false)
      expect(highRiskPendingSpec.isSatisfiedBy(highRisk)).toBe(true)

      // Normal: matches normalPendingSpec only
      expect(criticalSpec.isSatisfiedBy(normal)).toBe(false)
      expect(highRiskPendingSpec.isSatisfiedBy(normal)).toBe(false)
      expect(normalPendingSpec.isSatisfiedBy(normal)).toBe(true)
    })
  })
})
