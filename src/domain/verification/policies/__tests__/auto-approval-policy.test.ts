/**
 * Auto-Approval Policy Tests
 *
 * Tests for the policy that determines if a verification can be
 * automatically approved without manual review.
 */

import { describe, it, expect } from 'vitest'
import {
  AutoApprovalPolicy,
  type AutoApprovalContext,
} from '../auto-approval-policy'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { Result } from '@/domain/shared/types'

describe('AutoApprovalPolicy', () => {
  const createBaseContext = (overrides: Partial<AutoApprovalContext> = {}): AutoApprovalContext => {
    const trustScoreResult = TrustScore.create(80)
    if (!Result.isOk(trustScoreResult)) {
      throw new Error('Failed to create trust score')
    }

    return {
      trustScore: trustScoreResult.value,
      riskLevel: 'low',
      tier: 'bank_confirmed',
      fraudSignalCount: 0,
      maxFraudSeverity: 0,
      allStepsPassed: true,
      isVerifiedUser: true,
      stepConfidences: [85, 90, 80],
      isPreviouslyVerified: false,
      verificationDurationSeconds: 60,
      ...overrides,
    }
  }

  describe('evaluate', () => {
    describe('successful auto-approval scenarios', () => {
      it('should approve when all criteria are met', () => {
        const context = createBaseContext()
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(true)
          expect(result.value.blockingFactors).toHaveLength(0)
          expect(result.value.recommendedAction).toBeUndefined()
        }
      })

      it('should approve with perfect trust score', () => {
        const trustScoreResult = TrustScore.create(100)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(true)
        }
      })

      it('should approve when exactly at minimum trust score threshold', () => {
        const thresholds = AutoApprovalPolicy.getThresholds()
        const trustScoreResult = TrustScore.create(thresholds.minimumTrustScore)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(true)
        }
      })

      it('should approve with high step confidences', () => {
        const context = createBaseContext({
          stepConfidences: [95, 98, 92, 90],
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(true)
        }
      })
    })

    describe('trust score criterion', () => {
      it('should deny when trust score is below threshold', () => {
        const trustScoreResult = TrustScore.create(60)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('Trust score'))).toBe(true)
          expect(result.value.criteria.find(c => c.name === 'Trust Score Threshold')?.passed).toBe(false)
        }
      })

      it('should deny when trust score is very low', () => {
        const trustScoreResult = TrustScore.create(25)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.recommendedAction).toBe('reject')
        }
      })
    })

    describe('risk level criterion', () => {
      it('should deny when risk level is medium', () => {
        const context = createBaseContext({
          riskLevel: 'medium',
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('Risk level'))).toBe(true)
        }
      })

      it('should deny when risk level is high', () => {
        const context = createBaseContext({
          riskLevel: 'high',
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
        }
      })

      it('should deny when risk level is critical', () => {
        const context = createBaseContext({
          riskLevel: 'critical',
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
        }
      })
    })

    describe('fraud signals criterion', () => {
      it('should deny when any fraud signals are detected', () => {
        const context = createBaseContext({
          fraudSignalCount: 1,
          maxFraudSeverity: 1,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('fraud signal'))).toBe(true)
        }
      })

      it('should recommend rejection for severe fraud signals', () => {
        const context = createBaseContext({
          fraudSignalCount: 3,
          maxFraudSeverity: 3,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.recommendedAction).toBe('reject')
        }
      })

      it('should recommend rejection for critical fraud severity', () => {
        const context = createBaseContext({
          fraudSignalCount: 1,
          maxFraudSeverity: 4,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.recommendedAction).toBe('reject')
        }
      })
    })

    describe('all steps passed criterion', () => {
      it('should deny when not all steps passed', () => {
        const context = createBaseContext({
          allStepsPassed: false,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('verification steps failed'))).toBe(true)
        }
      })
    })

    describe('step confidence criterion', () => {
      it('should deny when average step confidence is below threshold', () => {
        const context = createBaseContext({
          stepConfidences: [50, 60, 55],
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('confidence'))).toBe(true)
        }
      })

      it('should pass when step confidences are empty', () => {
        const context = createBaseContext({
          stepConfidences: [],
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.blockingFactors.some(f => f.includes('Average confidence'))).toBe(true)
        }
      })

      it('should recommend additional verification for borderline confidence', () => {
        const context = createBaseContext({
          stepConfidences: [65, 68, 62],
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.recommendedAction).toBe('additional_verification')
        }
      })
    })

    describe('document value criterion', () => {
      it('should add blocking factor for high-value documents', () => {
        const thresholds = AutoApprovalPolicy.getThresholds()
        const context = createBaseContext({
          documentValue: thresholds.maximumDocumentValueForAutoApproval + 1,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          // Document value is an optional criterion, so it adds a blocking factor
          // but may not prevent auto-approval if other criteria pass
          expect(result.value.blockingFactors.some((f) => f.includes('Document value'))).toBe(true)
          const criterion = result.value.criteria.find((c) => c.name === 'Document Value Limit')
          expect(criterion?.passed).toBe(false)
          expect(criterion?.required).toBe(false)
        }
      })

      it('should approve for documents at value limit', () => {
        const thresholds = AutoApprovalPolicy.getThresholds()
        const context = createBaseContext({
          documentValue: thresholds.maximumDocumentValueForAutoApproval,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(true)
        }
      })

      it('should not check document value when not provided', () => {
        const context = createBaseContext()
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const valueCriterion = result.value.criteria.find(c => c.name === 'Document Value Limit')
          expect(valueCriterion).toBeUndefined()
        }
      })
    })

    describe('user approval history criterion', () => {
      it('should consider user approval rate when provided', () => {
        const context = createBaseContext({
          userApprovalRate: 0.9,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const historyCriterion = result.value.criteria.find(c => c.name === 'User Approval History')
          expect(historyCriterion?.passed).toBe(true)
        }
      })

      it('should flag low approval rate as non-blocking warning', () => {
        const context = createBaseContext({
          userApprovalRate: 0.5,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const historyCriterion = result.value.criteria.find(c => c.name === 'User Approval History')
          expect(historyCriterion?.passed).toBe(false)
          expect(historyCriterion?.required).toBe(false)
        }
      })
    })

    describe('duplicate check criterion', () => {
      it('should deny when document is a duplicate', () => {
        const context = createBaseContext({
          isPreviouslyVerified: true,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.some(f => f.includes('duplicate'))).toBe(true)
        }
      })
    })

    describe('verification duration criterion', () => {
      it('should flag suspiciously fast verification', () => {
        const context = createBaseContext({
          verificationDurationSeconds: 5,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.blockingFactors.some(f => f.includes('suspiciously fast'))).toBe(true)
        }
      })

      it('should flag excessively long verification', () => {
        const context = createBaseContext({
          verificationDurationSeconds: 7200, // 2 hours
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.blockingFactors.some(f => f.includes('too long'))).toBe(true)
        }
      })

      it('should accept reasonable duration', () => {
        const context = createBaseContext({
          verificationDurationSeconds: 300, // 5 minutes
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const durationCriterion = result.value.criteria.find(c => c.name === 'Verification Duration')
          expect(durationCriterion?.passed).toBe(true)
        }
      })

      it('should accept verification at minimum duration', () => {
        const context = createBaseContext({
          verificationDurationSeconds: 10,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const durationCriterion = result.value.criteria.find(c => c.name === 'Verification Duration')
          expect(durationCriterion?.passed).toBe(true)
        }
      })
    })

    describe('confidence calculation', () => {
      it('should have higher confidence for verified users', () => {
        const context1 = createBaseContext({ isVerifiedUser: true })
        const context2 = createBaseContext({ isVerifiedUser: false })

        const result1 = AutoApprovalPolicy.evaluate(context1)
        const result2 = AutoApprovalPolicy.evaluate(context2)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)
        if (Result.isOk(result1) && Result.isOk(result2)) {
          expect(result1.value.confidence).toBeGreaterThan(result2.value.confidence)
        }
      })

      it('should have higher confidence with high trust score', () => {
        const highTrustScore = TrustScore.create(95)
        const mediumTrustScore = TrustScore.create(75)

        if (!Result.isOk(highTrustScore) || !Result.isOk(mediumTrustScore)) return

        const context1 = createBaseContext({ trustScore: highTrustScore.value })
        const context2 = createBaseContext({ trustScore: mediumTrustScore.value })

        const result1 = AutoApprovalPolicy.evaluate(context1)
        const result2 = AutoApprovalPolicy.evaluate(context2)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)
        if (Result.isOk(result1) && Result.isOk(result2)) {
          expect(result1.value.confidence).toBeGreaterThan(result2.value.confidence)
        }
      })
    })

    describe('recommended action logic', () => {
      it('should recommend manual_review when blocked but not severe', () => {
        const context = createBaseContext({
          riskLevel: 'medium',
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendedAction).toBe('manual_review')
        }
      })

      it('should recommend reject for severe fraud', () => {
        const context = createBaseContext({
          fraudSignalCount: 3,
          maxFraudSeverity: 3,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendedAction).toBe('reject')
        }
      })

      it('should recommend additional_verification for borderline confidence', () => {
        const context = createBaseContext({
          stepConfidences: [65, 68, 62],
          riskLevel: 'low',
          fraudSignalCount: 0,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.recommendedAction).toBe('additional_verification')
        }
      })
    })

    describe('reason generation', () => {
      it('should generate approval reason with criteria count', () => {
        const context = createBaseContext()
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Auto-approval granted')
          expect(result.value.reason).toContain('criteria met')
        }
      })

      it('should generate denial reason with single blocking factor', () => {
        const context = createBaseContext({
          riskLevel: 'high',
          allStepsPassed: true,
          fraudSignalCount: 0,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('Auto-approval denied')
        }
      })

      it('should generate denial reason with multiple blocking factors', () => {
        const trustScoreResult = TrustScore.create(50)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
          riskLevel: 'high',
          fraudSignalCount: 2,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.reason).toContain('factors')
        }
      })
    })

    describe('edge cases', () => {
      it('should handle all criteria failing', () => {
        const trustScoreResult = TrustScore.create(20)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
          riskLevel: 'critical',
          fraudSignalCount: 5,
          maxFraudSeverity: 4,
          allStepsPassed: false,
          stepConfidences: [30, 25, 20],
          isPreviouslyVerified: true,
          verificationDurationSeconds: 3,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.canAutoApprove).toBe(false)
          expect(result.value.blockingFactors.length).toBeGreaterThan(3)
          expect(result.value.recommendedAction).toBe('reject')
        }
      })

      it('should handle zero in all numeric fields', () => {
        const trustScoreResult = TrustScore.create(80)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({
          trustScore: trustScoreResult.value,
          fraudSignalCount: 0,
          maxFraudSeverity: 0,
          verificationDurationSeconds: 60,
          documentValue: 0,
        })
        const result = AutoApprovalPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
      })
    })

    describe('getThresholds', () => {
      it('should return copy of thresholds', () => {
        const thresholds = AutoApprovalPolicy.getThresholds()

        expect(thresholds.minimumTrustScore).toBe(70)
        expect(thresholds.minimumStepConfidence).toBe(75)
        expect(thresholds.maximumFraudSignals).toBe(0)
        expect(thresholds.maximumDocumentValueForAutoApproval).toBe(10_000_000)
      })
    })
  })
})
