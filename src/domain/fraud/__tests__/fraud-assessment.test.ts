/**
 * Fraud Assessment Tests
 *
 * Tests for FraudDetection aggregate and related value objects (RiskScore, FraudScore).
 * Note: The codebase uses FraudDetection as the main aggregate, with FraudScore as
 * the risk scoring value object (similar to the conceptual RiskScore).
 */

import { describe, it, expect } from 'vitest'
import { FraudDetection } from '../aggregates/fraud-detection'
import { FraudScore } from '../value-objects/fraud-score'
import { FraudSignalType } from '../value-objects/fraud-signal-type'
import { FraudSignal } from '../entities/fraud-signal'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import { RiskScore } from '../value-objects/risk-score'
import { Result } from '@/domain/shared/types'

describe('FraudDetection', () => {
  describe('create', () => {
    it('should create a fraud detection with valid inputs', () => {
      const result = FraudDetection.create({
        context: 'verification',
        resourceId: 'resource-123',
        userId: 'user-123',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBe('user-123')
        expect(result.value.resourceId).toBe('resource-123')
        expect(result.value.context).toBe('verification')
        expect(result.value.signals).toHaveLength(0)
        expect(result.value.requiresReview).toBe(false)
      }
    })

    it('should create fraud detection with initial signals', () => {
      const signal = FraudSignal.create({
        signalType: FraudSignalType.create('document_tampering'),
        severity: RiskLevel.HIGH,
        description: 'Document has been modified',
        source: 'ai-detection',
      })

      const result = FraudDetection.create({
        context: 'document',
        resourceId: 'doc-456',
        userId: 'user-123',
        initialSignals: [signal],
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.signals).toHaveLength(1)
        expect(result.value.requiresReview).toBe(true)
      }
    })

    it('should handle different fraud contexts', () => {
      const contexts = ['verification', 'payment', 'identity', 'document', 'sponsorship', 'application', 'other'] as const

      for (const context of contexts) {
        const result = FraudDetection.create({
          context,
          resourceId: 'resource-123',
          userId: 'user-123',
        })
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.context).toBe(context)
        }
      }
    })
  })

  describe('addSignal', () => {
    it('should add a signal and recalculate risk', () => {
      const createResult = FraudDetection.create({
        context: 'payment',
        resourceId: 'payment-123',
        userId: 'user-123',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const detection = createResult.value
      const signal = FraudSignal.create({
        signalType: FraudSignalType.create('velocity_abuse'),
        severity: RiskLevel.MEDIUM,
        description: 'Multiple transactions detected',
        source: 'fraud-engine',
      })

      const addResult = detection.addSignal(signal)
      expect(Result.isOk(addResult)).toBe(true)
      expect(detection.signals).toHaveLength(1)
    })

    it('should accumulate signals correctly', () => {
      const createResult = FraudDetection.create({
        context: 'identity',
        resourceId: 'identity-123',
        userId: 'user-123',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const detection = createResult.value

      const signals = [
        FraudSignal.create({
          signalType: FraudSignalType.create('ip_anomaly'),
          severity: RiskLevel.LOW,
          description: 'IP from different region',
          source: 'geo-detection',
        }),
        FraudSignal.create({
          signalType: FraudSignalType.create('device_fingerprint'),
          severity: RiskLevel.LOW,
          description: 'New device detected',
          source: 'device-detection',
        }),
      ]

      for (const signal of signals) {
        const result = detection.addSignal(signal)
        expect(Result.isOk(result)).toBe(true)
      }

      expect(detection.signals).toHaveLength(2)
    })
  })

  describe('markReviewed', () => {
    it('should mark as reviewed with cleared decision', () => {
      const createResult = FraudDetection.create({
        context: 'document',
        resourceId: 'doc-123',
        userId: 'user-123',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const detection = createResult.value
      const reviewResult = detection.markReviewed('admin-123', 'cleared')

      expect(Result.isOk(reviewResult)).toBe(true)
      expect(detection.reviewedAt).toBeDefined()
      expect(detection.reviewedBy).toBe('admin-123')
      expect(detection.reviewDecision).toBe('cleared')
      expect(detection.requiresReview).toBe(false)
    })

    it('should mark as reviewed with blocked decision', () => {
      const createResult = FraudDetection.create({
        context: 'verification',
        resourceId: 'verification-123',
        userId: 'user-123',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const detection = createResult.value
      const reviewResult = detection.markReviewed('admin-456', 'blocked')

      expect(Result.isOk(reviewResult)).toBe(true)
      expect(detection.reviewDecision).toBe('blocked')
    })

    it('should reject double review', () => {
      const createResult = FraudDetection.create({
        context: 'payment',
        resourceId: 'payment-123',
        userId: 'user-123',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const detection = createResult.value
      detection.markReviewed('admin-123', 'cleared')
      const secondReviewResult = detection.markReviewed('admin-456', 'blocked')

      expect(Result.isOk(secondReviewResult)).toBe(false)
    })
  })
})

describe('FraudScore', () => {
  describe('create', () => {
    it('should create valid fraud score between 0-100', () => {
      const result = FraudScore.create(75)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.score).toBe(75)
      }
    })

    it('should create fraud score at boundary values', () => {
      const zeroResult = FraudScore.create(0)
      const maxResult = FraudScore.create(100)

      expect(Result.isOk(zeroResult)).toBe(true)
      expect(Result.isOk(maxResult)).toBe(true)
    })

    it('should reject fraud score below 0', () => {
      const result = FraudScore.create(-1)
      expect(Result.isOk(result)).toBe(false)
    })

    it('should reject fraud score above 100', () => {
      const result = FraudScore.create(150)
      expect(Result.isOk(result)).toBe(false)
    })
  })

  describe('riskLevel', () => {
    it('should return low risk for scores 0-39', () => {
      const result = FraudScore.create(25)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.riskLevel).toBe('low')
      }
    })

    it('should return medium risk for scores 40-69', () => {
      const result = FraudScore.create(55)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.riskLevel).toBe('medium')
      }
    })

    it('should return high risk for scores 70-89', () => {
      const result = FraudScore.create(80)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.riskLevel).toBe('high')
      }
    })

    it('should return critical risk for scores 90-100', () => {
      const result = FraudScore.create(95)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.riskLevel).toBe('critical')
      }
    })
  })

  describe('requiresManualReview', () => {
    it('should not require review for low scores', () => {
      const result = FraudScore.create(30)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.requiresManualReview()).toBe(false)
      }
    })

    it('should require review for medium and above scores', () => {
      const result = FraudScore.create(50)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.requiresManualReview()).toBe(true)
      }
    })
  })

  describe('fromSignals', () => {
    it('should return zero score for empty signals', () => {
      const result = FraudScore.fromSignals([])
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.score).toBe(0)
        expect(result.value.signalCount).toBe(0)
      }
    })

    it('should calculate weighted score from signals', () => {
      const signals = [
        FraudSignal.create({
          signalType: FraudSignalType.create('document_tampering'),
          severity: RiskLevel.CRITICAL,
          description: 'Document modified',
          source: 'ai',
        }),
      ]

      const result = FraudScore.fromSignals(signals)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.score).toBeGreaterThan(0)
        expect(result.value.signalCount).toBe(1)
      }
    })
  })
})

describe('RiskScore', () => {
  describe('create', () => {
    it('should create valid risk score between 0-100', () => {
      const result = RiskScore.create(75)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(75)
      }
    })

    it('should create risk score at boundary values', () => {
      const zeroResult = RiskScore.create(0)
      const maxResult = RiskScore.create(100)

      expect(Result.isOk(zeroResult)).toBe(true)
      expect(Result.isOk(maxResult)).toBe(true)

      if (Result.isOk(zeroResult)) {
        expect(zeroResult.value.value).toBe(0)
      }
      if (Result.isOk(maxResult)) {
        expect(maxResult.value.value).toBe(100)
      }
    })

    it('should reject invalid risk score below 0', () => {
      const result = RiskScore.create(-10)
      expect(Result.isOk(result)).toBe(false)
    })

    it('should reject invalid risk score above 100', () => {
      const result = RiskScore.create(150)
      expect(Result.isOk(result)).toBe(false)
    })

    it('should reject non-finite values', () => {
      const nanResult = RiskScore.create(NaN)
      const infinityResult = RiskScore.create(Infinity)

      expect(Result.isOk(nanResult)).toBe(false)
      expect(Result.isOk(infinityResult)).toBe(false)
    })
  })

  describe('category classification', () => {
    it('should classify low risk (0-25)', () => {
      const result = RiskScore.create(20)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isLow()).toBe(true)
        expect(result.value.category).toBe('low')
      }
    })

    it('should classify medium risk (26-50)', () => {
      const result = RiskScore.create(40)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isMedium()).toBe(true)
        expect(result.value.category).toBe('medium')
      }
    })

    it('should classify high risk (51-75)', () => {
      const result = RiskScore.create(65)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isHigh()).toBe(true)
        expect(result.value.category).toBe('high')
      }
    })

    it('should classify critical risk (76-100)', () => {
      const result = RiskScore.create(85)
      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isCritical()).toBe(true)
        expect(result.value.category).toBe('critical')
      }
    })
  })

  describe('factory methods', () => {
    it('should create low risk score', () => {
      const score = RiskScore.low()
      expect(score.isLow()).toBe(true)
    })

    it('should create medium risk score', () => {
      const score = RiskScore.medium()
      expect(score.isMedium()).toBe(true)
    })

    it('should create high risk score', () => {
      const score = RiskScore.high()
      expect(score.isHigh()).toBe(true)
    })

    it('should create critical risk score', () => {
      const score = RiskScore.critical()
      expect(score.isCritical()).toBe(true)
    })

    it('should create zero score', () => {
      const score = RiskScore.zero()
      expect(score.value).toBe(0)
      expect(score.isLow()).toBe(true)
    })

    it('should create maximum score', () => {
      const score = RiskScore.maximum()
      expect(score.value).toBe(100)
      expect(score.isCritical()).toBe(true)
    })
  })

  describe('requiresReview and requiresBlocking', () => {
    it('should not require review or blocking for low risk', () => {
      const score = RiskScore.low()
      expect(score.requiresReview()).toBe(false)
      expect(score.requiresBlocking()).toBe(false)
    })

    it('should not require review or blocking for medium risk', () => {
      const score = RiskScore.medium()
      expect(score.requiresReview()).toBe(false)
      expect(score.requiresBlocking()).toBe(false)
    })

    it('should require review but not blocking for high risk', () => {
      const score = RiskScore.high()
      expect(score.requiresReview()).toBe(true)
      expect(score.requiresBlocking()).toBe(false)
    })

    it('should require both review and blocking for critical risk', () => {
      const score = RiskScore.critical()
      expect(score.requiresReview()).toBe(true)
      expect(score.requiresBlocking()).toBe(true)
    })
  })

  describe('combine', () => {
    it('should combine multiple scores with weights', () => {
      const combined = RiskScore.combine([
        { score: RiskScore.low(20), weight: 1 },
        { score: RiskScore.high(70), weight: 1 },
      ])
      // Average of 20 and 70 = 45 (medium risk)
      expect(combined.value).toBe(45)
      expect(combined.isMedium()).toBe(true)
    })

    it('should return zero for empty array', () => {
      const combined = RiskScore.combine([])
      expect(combined.value).toBe(0)
    })

    it('should apply weights correctly', () => {
      const combined = RiskScore.combine([
        { score: RiskScore.low(10), weight: 3 },
        { score: RiskScore.high(70), weight: 1 },
      ])
      // Weighted average: (10*3 + 70*1) / (3+1) = 100/4 = 25
      expect(combined.value).toBe(25)
    })
  })

  describe('comparison methods', () => {
    it('should compare scores correctly', () => {
      const lowScore = RiskScore.low()
      const highScore = RiskScore.high()

      expect(highScore.isGreaterThan(lowScore)).toBe(true)
      expect(lowScore.isLessThan(highScore)).toBe(true)
      expect(highScore.isGreaterThanOrEqual(highScore)).toBe(true)
    })
  })

  describe('equality', () => {
    it('should return true for equal scores', () => {
      const resultA = RiskScore.create(50)
      const resultB = RiskScore.create(50)

      expect(Result.isOk(resultA)).toBe(true)
      expect(Result.isOk(resultB)).toBe(true)

      if (Result.isOk(resultA) && Result.isOk(resultB)) {
        expect(resultA.value.equals(resultB.value)).toBe(true)
      }
    })

    it('should return false for different scores', () => {
      const resultA = RiskScore.create(40)
      const resultB = RiskScore.create(60)

      expect(Result.isOk(resultA)).toBe(true)
      expect(Result.isOk(resultB)).toBe(true)

      if (Result.isOk(resultA) && Result.isOk(resultB)) {
        expect(resultA.value.equals(resultB.value)).toBe(false)
      }
    })
  })
})
