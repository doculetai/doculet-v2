/**
 * IdentityVerification Aggregate Root Tests
 *
 * Comprehensive tests for the IdentityVerification aggregate ensuring:
 * - Factory methods work correctly
 * - Domain events are raised correctly
 * - Business logic methods work as expected
 * - Invariants are enforced
 * - DDD patterns are properly implemented
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { IdentityVerification } from '../identity-verification'
import { IdentityVerificationId } from '../../value-objects/verification-id'
import { IdentityVerificationType } from '../../value-objects/verification-type'
import { IdentityVerificationStatus } from '../../value-objects/verification-status'
import { NameMatchResult } from '../../value-objects/name-match-result'
import { BVN } from '@/domain/shared/value-objects/bvn'
import { NIN } from '@/domain/shared/value-objects/nin'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import {
  IdentityVerificationRequestedEvent,
  IdentityVerificationStartedEvent,
  BVNVerifiedEvent,
  IdentityVerificationCompletedEvent,
} from '../../events/identity-events'

describe('IdentityVerification', () => {
  let validUserId: string
  let validBVN: BVN
  let validNIN: NIN

  beforeEach(() => {
    validUserId = UserId.generate().value
    validBVN = BVN.create('12345678901').value
    validNIN = NIN.create('12345678901').value
  })

  describe('create factory method', () => {
    it('should create BVN verification', () => {
      const result = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const verification = result.value
        expect(verification.userId).toBe(validUserId)
        expect(verification.verificationType.value).toBe('bvn')
        expect(verification.status.value).toBe('pending')
        expect(verification.bvn?.equals(validBVN)).toBe(true)
      }
    })

    it('should create NIN verification', () => {
      const result = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.nin(),
        providedName: 'John Doe',
        nin: validNIN,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.verificationType.value).toBe('nin')
        expect(result.value.nin?.equals(validNIN)).toBe(true)
      }
    })

    it('should raise IdentityVerificationRequestedEvent on creation', () => {
      const result = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const events = result.value.domainEvents
        expect(events).toHaveLength(1)
        expect(events[0]).toBeInstanceOf(IdentityVerificationRequestedEvent)
      }
    })

    it('should set expiry time', () => {
      const result = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
        expiresInMinutes: 60,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const verification = result.value
        expect(verification.expiresAt).toBeDefined()
        if (verification.expiresAt) {
          const now = new Date()
          expect(verification.expiresAt.getTime()).toBeGreaterThan(now.getTime())
        }
      }
    })
  })

  describe('startVerification', () => {
    it('should start verification', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      }).value
      verification.clearDomainEvents()

      verification.startVerification()

      expect(verification.status.value).toBe('in_progress')
      const events = verification.domainEvents
      expect(events).toHaveLength(1)
      expect(events[0]).toBeInstanceOf(IdentityVerificationStartedEvent)
    })
  })

  describe('recordBVNResult', () => {
    it('should record BVN verification result', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      }).value
      verification.startVerification()
      verification.clearDomainEvents()

      const nameMatch = NameMatchResult.create({
        providedName: 'John Doe',
        verifiedName: 'John Doe',
        similarityScore: 100,
      }).value

      const bvnResult = {
        verified: true,
        nameMatch,
        verifiedName: 'John Doe',
        dateOfBirth: '1990-01-01',
        phoneNumber: '+2348012345678',
      }

      verification.recordBVNResult(bvnResult)

      expect(verification.bvnResult).toBeDefined()
      expect(verification.bvnResult?.verified).toBe(true)
      const events = verification.domainEvents
      expect(events.length).toBeGreaterThan(0)
      const bvnEvent = events.find((e) => e instanceof BVNVerifiedEvent)
      expect(bvnEvent).toBeDefined()
    })
  })

  describe('completion', () => {
    it('should auto-complete verification when all steps are verified', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      }).value
      verification.startVerification()
      verification.clearDomainEvents()

      const nameMatch = NameMatchResult.create({
        providedName: 'John Doe',
        verifiedName: 'John Doe',
        similarityScore: 100,
      }).value

      // Recording a successful BVN result auto-completes for BVN-only verification
      verification.recordBVNResult({
        verified: true,
        nameMatch,
        verifiedName: 'John Doe',
      })

      expect(verification.status.value).toBe('completed')
      expect(verification.overallScore).toBeDefined()
      expect(verification.completedAt).toBeDefined()

      const events = verification.domainEvents
      const completedEvent = events.find((e) => e instanceof IdentityVerificationCompletedEvent)
      expect(completedEvent).toBeDefined()
    })
  })

  describe('fail', () => {
    it('should fail verification with reason', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      }).value
      verification.startVerification()
      verification.clearDomainEvents()

      verification.fail({
        reason: 'BVN verification failed',
        code: 'INVALID_BVN',
        failedStep: 'bvn',
        canRetry: true,
      })

      expect(verification.status.value).toBe('failed')
      expect(verification.failureDetails).toBeDefined()
      expect(verification.failureDetails?.reason).toBe('BVN verification failed')
    })
  })

  describe('retry', () => {
    it('should retry failed verification', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
      }).value
      verification.startVerification()
      verification.fail({
        reason: 'Temporary error',
        canRetry: true,
      })
      const initialAttemptCount = verification.attemptCount
      verification.clearDomainEvents()

      verification.retry()

      expect(verification.attemptCount).toBe(initialAttemptCount + 1)
      expect(verification.status.value).toBe('pending')
      expect(verification.failureDetails).toBeUndefined()
    })
  })

  describe('isExpired', () => {
    it('should detect expired verification', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
        expiresInMinutes: 60,
      }).value

      // Manually set expired time
      const expiredDate = new Date(Date.now() - 1000)
      ;(verification as any)._expiresAt = expiredDate

      expect(verification.isExpired).toBe(true)
    })

    it('should detect non-expired verification', () => {
      const verification = IdentityVerification.create({
        userId: validUserId,
        verificationType: IdentityVerificationType.bvn(),
        providedName: 'John Doe',
        bvn: validBVN,
        expiresInMinutes: 60,
      }).value

      expect(verification.isExpired).toBe(false)
    })
  })
})

