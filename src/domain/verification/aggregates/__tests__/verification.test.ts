/**
 * Verification Aggregate Root Tests
 *
 * Comprehensive tests for the Verification aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - Invariants are enforced
 * - DDD patterns are properly implemented
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { Verification } from '../verification'
import { VerificationId } from '../../value-objects/verification-id'
import { VerificationStatus } from '../../value-objects/verification-status'
import { DocumentId } from '@/domain/document/value-objects/document-id'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { VerificationTier } from '@/domain/shared/value-objects/verification-tier'
import { TrustScore } from '@/domain/shared/value-objects/trust-score'
import { RiskLevel } from '@/domain/shared/value-objects/risk-level'
import {
  VerificationStartedEvent,
  VerificationCompletedEvent,
  VerificationRejectedEvent,
  TrustScoreCalculatedEvent,
} from '../../events/verification-events'
import { FraudSignal } from '../../entities/fraud-signal'
import { VerificationResult } from '../../entities/verification-result'

describe('Verification', () => {
  let validDocumentId: DocumentId
  let validUserId: UserId
  let validTier: VerificationTier

  beforeEach(() => {
    validDocumentId = DocumentId.generate()
    validUserId = UserId.generate()
    validTier = VerificationTier.create('ai_only').value
  })

  describe('create factory method', () => {
    it('should create a new verification with required fields', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })

      expect(verification.documentId.equals(validDocumentId)).toBe(true)
      expect(verification.userId.equals(validUserId)).toBe(true)
      expect(verification.tier.equals(validTier)).toBe(true)
      expect(verification.status.value).toBe('pending')
      expect(verification.trustScore).toBeNull()
      expect(verification.riskLevel.value).toBe('low')
    })

    it('should raise VerificationStartedEvent on creation', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })

      const events = verification.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(VerificationStartedEvent)
    })

    it('should initialize with empty results and fraud signals', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })

      expect(verification.results).toHaveLength(0)
      expect(verification.fraudSignals).toHaveLength(0)
    })
  })

  describe('recordResult', () => {
    it('should record verification result', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })
      // Must start verification first (pending → in_progress)
      verification.start()
      verification.clearDomainEvents()

      // Create proper VerificationResult entity
      const result = VerificationResult.success(
        'ai_analysis',
        TrustScore.fromNumber(95),
        { extracted: true }
      )

      verification.recordResult(result)

      expect(verification.results).toHaveLength(1)
      expect(verification.results[0].stepType).toBe('ai_analysis')
      expect(verification.results[0].success).toBe(true)
    })
  })

  describe('calculateTrustScore', () => {
    it('should calculate trust score from results', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })
      // Must start verification first (pending → in_progress)
      verification.start()
      verification.clearDomainEvents()

      // Add proper VerificationResult entities
      const aiResult = VerificationResult.success(
        'ai_analysis',
        TrustScore.fromNumber(95),
        {}
      )
      verification.recordResult(aiResult)

      const fraudResult = VerificationResult.success(
        'fraud_check',
        TrustScore.fromNumber(90),
        {}
      )
      verification.recordResult(fraudResult)

      verification.calculateTrustScore()

      expect(verification.trustScore).not.toBeNull()
      if (verification.trustScore) {
        expect(verification.trustScore.value).toBeGreaterThan(0)
        expect(verification.trustScore.value).toBeLessThanOrEqual(100)
      }

      const events = verification.domainEvents
      const trustScoreEvent = events.find((e) => e instanceof TrustScoreCalculatedEvent)
      expect(trustScoreEvent).toBeDefined()
    })
  })

  describe('complete', () => {
    it('should complete verification with trust score', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })
      // Must transition through states: pending → in_progress → ai_complete → verified
      verification.start()
      const result = VerificationResult.success(
        'ai_analysis',
        TrustScore.fromNumber(95),
        {}
      )
      verification.recordResult(result) // Auto-transitions to ai_complete
      verification.calculateTrustScore()
      verification.clearDomainEvents()

      const certificateId = 'cert-123'
      verification.complete(certificateId)

      expect(verification.status.value).toBe('verified')
      expect(verification.certificateId).toBe(certificateId)

      const events = verification.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const completedEvent = events.find((e) => e instanceof VerificationCompletedEvent)
      expect(completedEvent).toBeDefined()
    })
  })

  describe('reject', () => {
    it('should reject verification with reason', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })
      // Must transition to in_progress before reject (state machine requirement)
      verification.start()
      verification.clearDomainEvents()

      const reason = 'High fraud risk detected'
      verification.reject(reason)

      expect(verification.status.value).toBe('rejected')
      expect(verification.rejectionReason).toBe(reason)

      const events = verification.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const rejectedEvent = events.find((e) => e instanceof VerificationRejectedEvent)
      expect(rejectedEvent).toBeDefined()
    })
  })

  describe('recordFraudSignal', () => {
    it('should record fraud signal', () => {
      const verification = Verification.create({
        documentId: validDocumentId,
        userId: validUserId,
        tier: validTier,
      })

      const fraudSignal = FraudSignal.create({
        signalType: 'suspicious_transactions',
        severity: RiskLevel.MEDIUM,
        description: 'Unusual transaction pattern',
        source: 'automated_check',
      })

      verification.recordFraudSignal(fraudSignal)

      expect(verification.fraudSignals).toHaveLength(1)
      expect(verification.fraudSignals[0].signalType).toBe('suspicious_transactions')
    })
  })
})

