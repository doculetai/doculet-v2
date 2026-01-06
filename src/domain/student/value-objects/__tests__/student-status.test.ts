/**
 * StudentStatus Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { StudentStatus, STUDENT_STATUSES } from '../student-status'
import { Result } from '@/domain/shared/types'

describe('StudentStatus', () => {
  describe('create', () => {
    it('should create StudentStatus from valid string', () => {
      const result = StudentStatus.create('pending')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })

    it('should normalize input to lowercase', () => {
      const result = StudentStatus.create('PENDING')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })

    it('should trim whitespace', () => {
      const result = StudentStatus.create('  active  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('active')
      }
    })

    it('should fail for invalid status', () => {
      const result = StudentStatus.create('invalid_status')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid status')
      }
    })

    it('should fail for empty string', () => {
      const result = StudentStatus.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for null value', () => {
      const result = StudentStatus.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it.each(STUDENT_STATUSES)('should accept valid status: %s', (status) => {
      const result = StudentStatus.create(status)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(status)
      }
    })
  })

  describe('fromTrusted', () => {
    it('should create StudentStatus without validation', () => {
      const status = StudentStatus.fromTrusted('active')

      expect(status.value).toBe('active')
    })
  })

  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = StudentStatus.pending()
      expect(status.value).toBe('pending')
      expect(status.isPending()).toBe(true)
    })

    it('should create active status', () => {
      const status = StudentStatus.active()
      expect(status.value).toBe('active')
      expect(status.isActive()).toBe(true)
    })

    it('should create graduated status', () => {
      const status = StudentStatus.graduated()
      expect(status.value).toBe('graduated')
      expect(status.isGraduated()).toBe(true)
    })

    it('should create withdrawn status', () => {
      const status = StudentStatus.withdrawn()
      expect(status.value).toBe('withdrawn')
      expect(status.isWithdrawn()).toBe(true)
    })

    it('should create suspended status', () => {
      const status = StudentStatus.suspended()
      expect(status.value).toBe('suspended')
      expect(status.isSuspended()).toBe(true)
    })
  })

  describe('metadata', () => {
    it('should return correct label', () => {
      const status = StudentStatus.active()
      expect(status.label).toBe('Active')
    })

    it('should return correct description', () => {
      const status = StudentStatus.active()
      expect(status.description).toBeDefined()
    })

    it('should indicate terminal states', () => {
      expect(StudentStatus.graduated().isTerminal).toBe(true)
      expect(StudentStatus.withdrawn().isTerminal).toBe(true)
      expect(StudentStatus.active().isTerminal).toBe(false)
    })

    it('should indicate if action is required', () => {
      expect(StudentStatus.pending().requiresAction).toBe(true)
      expect(StudentStatus.active().requiresAction).toBe(false)
    })
  })

  describe('state machine', () => {
    it('should allow valid transition from pending to profile_incomplete', () => {
      const current = StudentStatus.pending()
      const target = StudentStatus.profileIncomplete()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should allow valid transition from active to graduated', () => {
      const current = StudentStatus.active()
      const target = StudentStatus.graduated()

      expect(current.canTransitionTo(target)).toBe(true)
    })

    it('should disallow invalid transition from pending to active', () => {
      const current = StudentStatus.pending()
      const target = StudentStatus.active()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should disallow transition from terminal state', () => {
      const current = StudentStatus.graduated()
      const target = StudentStatus.active()

      expect(current.canTransitionTo(target)).toBe(false)
    })

    it('should successfully transition when valid', () => {
      const current = StudentStatus.active()
      const target = StudentStatus.graduated()
      const result = current.transitionTo(target)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('graduated')
      }
    })

    it('should fail transition when invalid', () => {
      const current = StudentStatus.pending()
      const target = StudentStatus.graduated()
      const result = current.transitionTo(target)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.currentState).toBe('pending')
        expect(result.error.attemptedState).toBe('graduated')
      }
    })

    it('should return valid transitions', () => {
      const status = StudentStatus.active()
      const validTransitions = status.getValidTransitions()

      expect(validTransitions.length).toBeGreaterThan(0)
      expect(validTransitions.some((s) => s.isGraduated())).toBe(true)
    })
  })

  describe('predicates', () => {
    it('should correctly identify if student is in good standing', () => {
      expect(StudentStatus.verified().isInGoodStanding()).toBe(true)
      expect(StudentStatus.enrolled().isInGoodStanding()).toBe(true)
      expect(StudentStatus.active().isInGoodStanding()).toBe(true)
      expect(StudentStatus.pending().isInGoodStanding()).toBe(false)
    })

    it('should correctly identify if student needs onboarding', () => {
      expect(StudentStatus.pending().needsOnboarding()).toBe(true)
      expect(StudentStatus.profileIncomplete().needsOnboarding()).toBe(true)
      expect(StudentStatus.active().needsOnboarding()).toBe(false)
    })

    it('should correctly identify if student is studying', () => {
      expect(StudentStatus.enrolled().isStudying()).toBe(true)
      expect(StudentStatus.active().isStudying()).toBe(true)
      expect(StudentStatus.graduated().isStudying()).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal statuses', () => {
      const status1 = StudentStatus.active()
      const status2 = StudentStatus.active()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should return false for different statuses', () => {
      const status1 = StudentStatus.active()
      const status2 = StudentStatus.pending()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the status value', () => {
      const status = StudentStatus.active()
      expect(status.toString()).toBe('active')
    })
  })

  describe('toJSON', () => {
    it('should return the status value for JSON serialization', () => {
      const status = StudentStatus.active()
      expect(status.toJSON()).toBe('active')
    })
  })
})
