/**
 * VerificationStatus Value Object Tests
 *
 * Comprehensive tests for the VerificationStatus value object ensuring:
 * - Factory methods work correctly
 * - State transitions are validated
 * - Status metadata is correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { VerificationStatus } from '../verification-status'

describe('VerificationStatus', () => {
  describe('static instances', () => {
    it('should have PENDING instance', () => {
      expect(VerificationStatus.PENDING.value).toBe('pending')
    })

    it('should have IN_PROGRESS instance', () => {
      expect(VerificationStatus.IN_PROGRESS.value).toBe('in_progress')
    })

    it('should have VERIFIED instance', () => {
      expect(VerificationStatus.VERIFIED.value).toBe('verified')
    })

    it('should have REJECTED instance', () => {
      expect(VerificationStatus.REJECTED.value).toBe('rejected')
    })
  })

  describe('fromString', () => {
    it('should create status from valid string', () => {
      const status = VerificationStatus.fromString('pending')
      expect(status.value).toBe('pending')
    })

    it('should throw error for invalid string', () => {
      expect(() => VerificationStatus.fromString('invalid')).toThrow()
    })
  })

  describe('state transitions', () => {
    it('should allow transition from pending to in_progress', () => {
      const pending = VerificationStatus.PENDING
      const inProgress = VerificationStatus.IN_PROGRESS

      expect(pending.canTransitionTo(inProgress)).toBe(true)
    })

    it('should allow transition from in_progress to ai_complete', () => {
      const inProgress = VerificationStatus.IN_PROGRESS
      const aiComplete = VerificationStatus.AI_COMPLETE

      expect(inProgress.canTransitionTo(aiComplete)).toBe(true)
    })

    it('should allow transition from ai_complete to verified', () => {
      const aiComplete = VerificationStatus.AI_COMPLETE
      const verified = VerificationStatus.VERIFIED

      expect(aiComplete.canTransitionTo(verified)).toBe(true)
    })

    it('should not allow transition from verified to rejected', () => {
      const verified = VerificationStatus.VERIFIED
      const rejected = VerificationStatus.REJECTED

      expect(verified.canTransitionTo(rejected)).toBe(false)
    })

    it('should not allow transition from rejected (final state)', () => {
      const rejected = VerificationStatus.REJECTED
      const verified = VerificationStatus.VERIFIED

      expect(rejected.canTransitionTo(verified)).toBe(false)
    })

    it('should return allowed transitions', () => {
      const pending = VerificationStatus.PENDING
      const transitions = pending.allowedTransitions()

      expect(transitions).toContain('in_progress')
      expect(transitions).toContain('cancelled')
    })
  })

  describe('status predicates', () => {
    it('should correctly identify final states', () => {
      expect(VerificationStatus.VERIFIED.isFinal()).toBe(true)
      expect(VerificationStatus.REJECTED.isFinal()).toBe(true)
      expect(VerificationStatus.EXPIRED.isFinal()).toBe(true)
      expect(VerificationStatus.CANCELLED.isFinal()).toBe(true)
    })

    it('should correctly identify active states', () => {
      expect(VerificationStatus.PENDING.isActive()).toBe(true)
      expect(VerificationStatus.IN_PROGRESS.isActive()).toBe(true)
      expect(VerificationStatus.VERIFIED.isActive()).toBe(false)
    })

    it('should correctly identify successful status', () => {
      expect(VerificationStatus.VERIFIED.isSuccessful()).toBe(true)
      expect(VerificationStatus.REJECTED.isSuccessful()).toBe(false)
    })

    it('should correctly identify failed status', () => {
      expect(VerificationStatus.REJECTED.isFailed()).toBe(true)
      expect(VerificationStatus.REJECTED.isRejected()).toBe(true)
      expect(VerificationStatus.VERIFIED.isFailed()).toBe(false)
    })

    it('should correctly identify pending status', () => {
      expect(VerificationStatus.PENDING.isPending()).toBe(true)
      expect(VerificationStatus.IN_PROGRESS.isPending()).toBe(false)
    })

    it('should correctly identify in progress status', () => {
      expect(VerificationStatus.IN_PROGRESS.isInProgress()).toBe(true)
      expect(VerificationStatus.PENDING.isInProgress()).toBe(false)
    })
  })

  describe('metadata', () => {
    it('should return correct name for all statuses', () => {
      expect(VerificationStatus.PENDING.name).toBe('Pending')
      expect(VerificationStatus.VERIFIED.name).toBe('Verified')
      expect(VerificationStatus.REJECTED.name).toBe('Rejected')
    })

    it('should return correct description for all statuses', () => {
      expect(VerificationStatus.PENDING.description).toBeTruthy()
      expect(VerificationStatus.VERIFIED.description).toBeTruthy()
    })
  })

  describe('equality', () => {
    it('should be equal to another status with same value', () => {
      const status1 = VerificationStatus.PENDING
      const status2 = VerificationStatus.fromString('pending')

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to status with different value', () => {
      expect(VerificationStatus.PENDING.equals(VerificationStatus.VERIFIED)).toBe(false)
    })
  })
})

