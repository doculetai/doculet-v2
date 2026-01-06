/**
 * EnrollmentStatus Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { EnrollmentStatus, ENROLLMENT_STATUSES } from '../enrollment-status'
import { Result } from '@/domain/shared/types'

describe('EnrollmentStatus', () => {
  describe('create', () => {
    it('should create EnrollmentStatus from valid string', () => {
      const result = EnrollmentStatus.create('pending')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })

    it('should fail for invalid status', () => {
      const result = EnrollmentStatus.create('invalid_status')

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(ENROLLMENT_STATUSES)('should accept valid status: %s', (status) => {
      const result = EnrollmentStatus.create(status)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(status)
      }
    })
  })

  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = EnrollmentStatus.pending()
      expect(status.value).toBe('pending')
      expect(status.isPending()).toBe(true)
    })

    it('should create active status', () => {
      const status = EnrollmentStatus.active()
      expect(status.value).toBe('active')
      expect(status.isActiveEnrollment()).toBe(true)
    })

    it('should create completed status', () => {
      const status = EnrollmentStatus.completed()
      expect(status.value).toBe('completed')
      expect(status.isCompleted()).toBe(true)
    })

    it('should create withdrawn status', () => {
      const status = EnrollmentStatus.withdrawn()
      expect(status.value).toBe('withdrawn')
      expect(status.isWithdrawn()).toBe(true)
    })

    it('should create deferred status', () => {
      const status = EnrollmentStatus.deferred()
      expect(status.value).toBe('deferred')
      expect(status.isDeferred()).toBe(true)
    })

    it('should create suspended status', () => {
      const status = EnrollmentStatus.suspended()
      expect(status.value).toBe('suspended')
      expect(status.isSuspended()).toBe(true)
    })
  })

  describe('metadata', () => {
    it('should return correct label', () => {
      const status = EnrollmentStatus.pending()
      expect(status.label).toBe('Pending')
    })

    it('should return correct description', () => {
      const status = EnrollmentStatus.pending()
      expect(status.description).toContain('pending')
    })

    it('should indicate terminal states', () => {
      expect(EnrollmentStatus.completed().isTerminal).toBe(true)
      expect(EnrollmentStatus.withdrawn().isTerminal).toBe(true)
      expect(EnrollmentStatus.pending().isTerminal).toBe(false)
      expect(EnrollmentStatus.active().isTerminal).toBe(false)
    })

    it('should indicate active status', () => {
      expect(EnrollmentStatus.active().isActive).toBe(true)
      expect(EnrollmentStatus.pending().isActive).toBe(false)
      expect(EnrollmentStatus.completed().isActive).toBe(false)
    })
  })

  describe('predicates', () => {
    it('should correctly identify activation ability', () => {
      expect(EnrollmentStatus.pending().canBeActivated()).toBe(true)
      expect(EnrollmentStatus.deferred().canBeActivated()).toBe(false)
      expect(EnrollmentStatus.suspended().canBeActivated()).toBe(true)
      expect(EnrollmentStatus.completed().canBeActivated()).toBe(false)
    })

    it('should correctly identify withdrawal ability', () => {
      expect(EnrollmentStatus.pending().canBeWithdrawn()).toBe(true)
      expect(EnrollmentStatus.active().canBeWithdrawn()).toBe(true)
      expect(EnrollmentStatus.deferred().canBeWithdrawn()).toBe(true)
      expect(EnrollmentStatus.completed().canBeWithdrawn()).toBe(false)
      expect(EnrollmentStatus.withdrawn().canBeWithdrawn()).toBe(false)
    })
  })

  describe('state machine', () => {
    it('should allow valid transition from pending to active', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.active()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from pending to withdrawn', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.withdrawn()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from pending to deferred', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.deferred()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from active to completed', () => {
      const current = EnrollmentStatus.active()
      const target = EnrollmentStatus.completed()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from active to suspended', () => {
      const current = EnrollmentStatus.active()
      const target = EnrollmentStatus.suspended()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from suspended to active', () => {
      const current = EnrollmentStatus.suspended()
      const target = EnrollmentStatus.active()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from deferred to pending', () => {
      const current = EnrollmentStatus.deferred()
      const target = EnrollmentStatus.pending()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should disallow invalid transition from pending to completed', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.completed()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should disallow transition from terminal state', () => {
      const current = EnrollmentStatus.completed()
      const target = EnrollmentStatus.active()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should successfully transition when valid', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.active()
      const result = current.transitionTo(target)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('active')
      }
    })

    it('should fail transition when invalid', () => {
      const current = EnrollmentStatus.pending()
      const target = EnrollmentStatus.completed()
      const result = current.transitionTo(target)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.currentState).toBe('pending')
        expect(result.error.attemptedState).toBe('completed')
      }
    })

    it('should return valid transitions', () => {
      const status = EnrollmentStatus.pending()
      const validTransitions = status.getValidTransitions()

      expect(validTransitions).toContain('active')
      expect(validTransitions).toContain('withdrawn')
      expect(validTransitions).toContain('deferred')
    })
  })

  describe('equals', () => {
    it('should return true for equal statuses', () => {
      const status1 = EnrollmentStatus.pending()
      const status2 = EnrollmentStatus.pending()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should return false for different statuses', () => {
      const status1 = EnrollmentStatus.pending()
      const status2 = EnrollmentStatus.active()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the status value', () => {
      const status = EnrollmentStatus.pending()
      expect(status.toString()).toBe('pending')
    })
  })

  describe('toJSON', () => {
    it('should return serializable object', () => {
      const status = EnrollmentStatus.active()
      const json = status.toJSON()

      expect(json.value).toBe('active')
      expect(json.label).toBe('Active')
      expect(json.isTerminal).toBe(false)
      expect(json.isActive).toBe(true)
    })
  })
})
