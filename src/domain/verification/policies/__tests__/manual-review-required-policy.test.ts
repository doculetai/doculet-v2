/**
 * Manual Review Required Policy Tests
 *
 * Tests for the policy that determines if a verification requires
 * manual review by a human reviewer.
 */

import { describe, it, expect } from 'vitest'
import {
  ManualReviewRequiredPolicy,
  type ManualReviewContext,
  type FraudSignalInfo,
} from '../manual-review-required-policy'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { Result } from '@/domain/shared/types'

describe('ManualReviewRequiredPolicy', () => {
  const createBaseContext = (overrides: Partial<ManualReviewContext> = {}): ManualReviewContext => {
    const trustScoreResult = TrustScore.create(80)
    if (!Result.isOk(trustScoreResult)) {
      throw new Error('Failed to create trust score')
    }

    return {
      trustScore: trustScoreResult.value,
      riskLevel: 'low',
      tier: 'bank_confirmed',
      fraudSignals: [],
      hasConflictingResults: false,
      stepConfidences: new Map([['document_analysis', 85], ['data_extraction', 90]]),
      previousManualReviews: { total: 0, approved: 0, rejected: 0 },
      isResubmission: false,
      resubmissionCount: 0,
      userAccountFlags: [],
      accountAgeDays: 60,
      hasRedactedContent: false,
      ocrConfidenceLow: false,
      ...overrides,
    }
  }

  describe('evaluate', () => {
    describe('no manual review required', () => {
      it('should not require manual review when all criteria are clean', () => {
        const context = createBaseContext()
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(false)
          expect(result.value.triggers).toHaveLength(0)
          expect(result.value.reason).toContain('No manual review required')
        }
      })
    })

    describe('risk level triggers', () => {
      it('should require manual review for high risk level', () => {
        const context = createBaseContext({ riskLevel: 'high' })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'High Risk Level')).toBe(true)
          expect(result.value.priority).toBe('high')
        }
      })

      it('should require urgent manual review for critical risk level', () => {
        const context = createBaseContext({ riskLevel: 'critical' })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.priority).toBe('urgent')
          const trigger = result.value.triggers.find(t => t.name === 'High Risk Level')
          expect(trigger?.severity).toBe('critical')
        }
      })

      it('should not trigger for low risk level', () => {
        const context = createBaseContext({ riskLevel: 'low' })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'High Risk Level')).toBe(false)
        }
      })

      it('should not trigger for medium risk level', () => {
        const context = createBaseContext({ riskLevel: 'medium' })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'High Risk Level')).toBe(false)
        }
      })
    })

    describe('fraud signal triggers', () => {
      it('should trigger for document_tampering fraud signal', () => {
        const fraudSignal: FraudSignalInfo = {
          type: 'document_tampering',
          severity: 3,
          description: 'Document shows signs of tampering',
          source: 'ai_analysis',
        }
        const context = createBaseContext({ fraudSignals: [fraudSignal] })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('Document authenticity')
          expect(result.value.reviewFocusAreas).toContain('Image manipulation analysis')
        }
      })

      it('should trigger for identity_mismatch fraud signal', () => {
        const fraudSignal: FraudSignalInfo = {
          type: 'identity_mismatch',
          severity: 2,
          description: 'Name does not match user profile',
          source: 'data_comparison',
        }
        const context = createBaseContext({ fraudSignals: [fraudSignal] })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('Identity verification')
        }
      })

      it('should assign critical severity for severity 4 fraud signals', () => {
        const fraudSignal: FraudSignalInfo = {
          type: 'document_tampering',
          severity: 4,
          description: 'Critical tampering detected',
          source: 'forensic_analysis',
        }
        const context = createBaseContext({ fraudSignals: [fraudSignal] })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const trigger = result.value.triggers.find(t => t.name.includes('document_tampering'))
          expect(trigger?.severity).toBe('critical')
          expect(result.value.priority).toBe('urgent')
        }
      })

      it('should handle multiple fraud signals', () => {
        const fraudSignals: FraudSignalInfo[] = [
          { type: 'document_tampering', severity: 2, description: 'Tampering', source: 'ai' },
          { type: 'inconsistent_data', severity: 2, description: 'Inconsistent', source: 'ai' },
          { type: 'velocity_abuse', severity: 1, description: 'Fast submissions', source: 'system' },
        ]
        const context = createBaseContext({ fraudSignals })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.length).toBeGreaterThanOrEqual(3)
        }
      })
    })

    describe('trust score triggers', () => {
      it('should trigger for borderline trust score', () => {
        const trustScoreResult = TrustScore.create(60)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({ trustScore: trustScoreResult.value })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Borderline Trust Score')).toBe(true)
        }
      })

      it('should trigger for very low trust score', () => {
        const trustScoreResult = TrustScore.create(30)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({ trustScore: trustScoreResult.value })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Very Low Trust Score')).toBe(true)
        }
      })

      it('should not trigger for high trust score', () => {
        const trustScoreResult = TrustScore.create(90)
        if (!Result.isOk(trustScoreResult)) return

        const context = createBaseContext({ trustScore: trustScoreResult.value })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name.includes('Trust Score'))).toBe(false)
        }
      })
    })

    describe('conflicting results trigger', () => {
      it('should trigger when verification steps have conflicting results', () => {
        const context = createBaseContext({ hasConflictingResults: true })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Conflicting Verification Results')).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('Verification step comparison')
        }
      })
    })

    describe('document value trigger', () => {
      it('should trigger for high-value documents', () => {
        const context = createBaseContext({ documentValue: 10_000_000 })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'High Document Value')).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('Financial figures verification')
        }
      })

      it('should not trigger for normal value documents', () => {
        const context = createBaseContext({ documentValue: 1_000_000 })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'High Document Value')).toBe(false)
        }
      })
    })

    describe('resubmission trigger', () => {
      it('should trigger for resubmissions', () => {
        const context = createBaseContext({
          isResubmission: true,
          resubmissionCount: 1,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Document Resubmission')).toBe(true)
        }
      })

      it('should have higher severity for multiple resubmissions', () => {
        const context = createBaseContext({
          isResubmission: true,
          resubmissionCount: 3,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const trigger = result.value.triggers.find(t => t.name === 'Document Resubmission')
          expect(trigger?.severity).toBe('high')
        }
      })
    })

    describe('account flags trigger', () => {
      it('should trigger when user has account flags', () => {
        const context = createBaseContext({
          userAccountFlags: ['previous_fraud_attempt', 'chargeback_history'],
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'User Account Flags')).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('User account history')
        }
      })
    })

    describe('new account trigger', () => {
      it('should trigger for new accounts', () => {
        const context = createBaseContext({ accountAgeDays: 3 })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'New Account')).toBe(true)
        }
      })

      it('should not trigger for established accounts', () => {
        const context = createBaseContext({ accountAgeDays: 30 })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'New Account')).toBe(false)
        }
      })
    })

    describe('redacted content trigger', () => {
      it('should trigger when document has redacted content', () => {
        const context = createBaseContext({ hasRedactedContent: true })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Redacted Content Detected')).toBe(true)
          expect(result.value.reviewFocusAreas).toContain('Redacted sections')
        }
      })
    })

    describe('low OCR confidence trigger', () => {
      it('should trigger when OCR confidence is low', () => {
        const context = createBaseContext({ ocrConfidenceLow: true })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'Low OCR Confidence')).toBe(true)
        }
      })
    })

    describe('step confidence triggers', () => {
      it('should trigger for low confidence steps', () => {
        const context = createBaseContext({
          stepConfidences: new Map([
            ['document_analysis', 40],
            ['data_extraction', 50],
          ]),
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name.includes('Low Confidence'))).toBe(true)
        }
      })

      it('should not trigger for high confidence steps', () => {
        const context = createBaseContext({
          stepConfidences: new Map([
            ['document_analysis', 85],
            ['data_extraction', 90],
          ]),
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name.includes('Low Confidence'))).toBe(false)
        }
      })
    })

    describe('previous review history trigger', () => {
      it('should trigger for high rejection rate', () => {
        const context = createBaseContext({
          previousManualReviews: { total: 4, approved: 1, rejected: 3 },
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiresManualReview).toBe(true)
          expect(result.value.triggers.some(t => t.name === 'High Rejection Rate')).toBe(true)
        }
      })

      it('should not trigger when insufficient history', () => {
        const context = createBaseContext({
          previousManualReviews: { total: 1, approved: 0, rejected: 1 },
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'High Rejection Rate')).toBe(false)
        }
      })

      it('should not trigger for good approval history', () => {
        const context = createBaseContext({
          previousManualReviews: { total: 10, approved: 9, rejected: 1 },
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.triggers.some(t => t.name === 'High Rejection Rate')).toBe(false)
        }
      })
    })

    describe('priority calculation', () => {
      it('should assign urgent priority for critical triggers', () => {
        const fraudSignal: FraudSignalInfo = {
          type: 'document_tampering',
          severity: 4,
          description: 'Critical',
          source: 'forensic',
        }
        const context = createBaseContext({ fraudSignals: [fraudSignal] })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('urgent')
        }
      })

      it('should assign high priority for multiple high-severity triggers', () => {
        const context = createBaseContext({
          riskLevel: 'high',
          userAccountFlags: ['flag1'],
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('high')
        }
      })

      it('should assign medium priority for medium triggers', () => {
        const context = createBaseContext({
          isResubmission: true,
          resubmissionCount: 1,
          hasRedactedContent: true,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('medium')
        }
      })

      it('should assign low priority for low-severity triggers only', () => {
        const context = createBaseContext({
          accountAgeDays: 5,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('low')
        }
      })
    })

    describe('complexity calculation', () => {
      it('should calculate higher complexity for more triggers', () => {
        const context = createBaseContext({
          riskLevel: 'high',
          hasConflictingResults: true,
          hasRedactedContent: true,
          ocrConfidenceLow: true,
          tier: 'full',
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.complexity).toBeGreaterThanOrEqual(3)
        }
      })

      it('should have low complexity for simple review', () => {
        const context = createBaseContext({
          accountAgeDays: 5,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.complexity).toBeLessThanOrEqual(2)
        }
      })
    })

    describe('expertise level determination', () => {
      it('should require specialist for critical triggers with high complexity', () => {
        const fraudSignal: FraudSignalInfo = {
          type: 'document_tampering',
          severity: 4,
          description: 'Critical',
          source: 'forensic',
        }
        const context = createBaseContext({
          fraudSignals: [fraudSignal],
          riskLevel: 'critical',
          hasConflictingResults: true,
          tier: 'full',
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiredExpertiseLevel).toBe('specialist')
        }
      })

      it('should require senior for high complexity', () => {
        const context = createBaseContext({
          riskLevel: 'high',
          hasConflictingResults: true,
          hasRedactedContent: true,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(['senior', 'specialist']).toContain(result.value.requiredExpertiseLevel)
        }
      })

      it('should allow junior for low complexity', () => {
        const context = createBaseContext({
          accountAgeDays: 5,
        })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.requiredExpertiseLevel).toBe('junior')
        }
      })
    })

    describe('review focus areas', () => {
      it('should remove duplicate focus areas', () => {
        const fraudSignals: FraudSignalInfo[] = [
          { type: 'document_tampering', severity: 2, description: 'Tampering', source: 'ai' },
          { type: 'document_tampering', severity: 3, description: 'More tampering', source: 'forensic' },
        ]
        const context = createBaseContext({ fraudSignals })
        const result = ManualReviewRequiredPolicy.evaluate(context)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const documentAuthenticityCount = result.value.reviewFocusAreas.filter(
            a => a === 'Document authenticity'
          ).length
          expect(documentAuthenticityCount).toBe(1)
        }
      })
    })

    describe('getThresholds', () => {
      it('should return copy of thresholds', () => {
        const thresholds = ManualReviewRequiredPolicy.getThresholds()

        expect(thresholds.trustScoreBorderline).toEqual({ min: 50, max: 70 })
        expect(thresholds.documentValueThreshold).toBe(5_000_000)
        expect(thresholds.maxResubmissions).toBe(2)
        expect(thresholds.newAccountAgeDays).toBe(7)
      })
    })
  })
})
