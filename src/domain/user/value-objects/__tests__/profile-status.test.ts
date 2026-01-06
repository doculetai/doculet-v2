/**
 * ProfileStatus Value Object Tests
 *
 * Comprehensive tests for the ProfileStatus value object ensuring:
 * - Factory methods work correctly
 * - State transitions are validated
 * - Status metadata is correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { ProfileStatus, PROFILE_STATUSES } from '../profile-status'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

describe('ProfileStatus', () => {
  describe('create factory method', () => {
    it('should create valid status for all status types', () => {
      for (const statusValue of PROFILE_STATUSES) {
        const result = ProfileStatus.create(statusValue)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(statusValue)
        }
      }
    })

    it('should normalize status to lowercase', () => {
      const result = ProfileStatus.create('PENDING')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })

    it('should reject invalid status', () => {
      const result = ProfileStatus.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = ProfileStatus.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = ProfileStatus.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('factory methods', () => {
    it('should create pending status', () => {
      const status = ProfileStatus.pending()
      expect(status.value).toBe('pending')
    })

    it('should create onboarding status', () => {
      const status = ProfileStatus.onboarding()
      expect(status.value).toBe('onboarding')
    })

    it('should create active status', () => {
      const status = ProfileStatus.active()
      expect(status.value).toBe('active')
    })

    it('should create suspended status', () => {
      const status = ProfileStatus.suspended()
      expect(status.value).toBe('suspended')
    })

    it('should create deactivated status', () => {
      const status = ProfileStatus.deactivated()
      expect(status.value).toBe('deactivated')
    })

    it('should create deleted status', () => {
      const status = ProfileStatus.deleted()
      expect(status.value).toBe('deleted')
    })
  })

  describe('state transitions', () => {
    it('should allow valid transitions', () => {
      const pending = ProfileStatus.pending()
      const onboarding = ProfileStatus.onboarding()

      const result = pending.transitionTo(onboarding)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject invalid transitions', () => {
      const pending = ProfileStatus.pending()
      const active = ProfileStatus.active()

      const result = pending.transitionTo(active)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(InvalidStateTransitionError)
      }
    })

    it('should allow transition from pending to onboarding', () => {
      const pending = ProfileStatus.pending()
      const onboarding = ProfileStatus.onboarding()

      expect(pending.canTransitionTo(onboarding)).toBe(true)
    })

    it('should allow transition from onboarding to active', () => {
      const onboarding = ProfileStatus.onboarding()
      const active = ProfileStatus.active()

      expect(onboarding.canTransitionTo(active)).toBe(true)
    })

    it('should allow transition from active to suspended', () => {
      const active = ProfileStatus.active()
      const suspended = ProfileStatus.suspended()

      expect(active.canTransitionTo(suspended)).toBe(true)
    })

    it('should not allow transition from deleted (terminal state)', () => {
      const deleted = ProfileStatus.deleted()
      const active = ProfileStatus.active()

      expect(deleted.canTransitionTo(active)).toBe(false)
    })

    it('should return valid transitions', () => {
      const pending = ProfileStatus.pending()
      const transitions = pending.getValidTransitions()

      expect(transitions.length).toBeGreaterThan(0)
      expect(transitions.some((s) => s.value === 'onboarding')).toBe(true)
    })
  })

  describe('status metadata', () => {
    it('should return correct label for all statuses', () => {
      for (const statusValue of PROFILE_STATUSES) {
        const status = ProfileStatus.create(statusValue).value

        expect(status.label).toBeTruthy()
        expect(typeof status.label).toBe('string')
      }
    })

    it('should identify terminal states correctly', () => {
      const deleted = ProfileStatus.deleted()
      expect(deleted.isTerminal).toBe(true)

      const active = ProfileStatus.active()
      expect(active.isTerminal).toBe(false)
    })

    it('should identify login capability correctly', () => {
      const active = ProfileStatus.active()
      expect(active.canLogin).toBe(true)

      const suspended = ProfileStatus.suspended()
      expect(suspended.canLogin).toBe(false)

      const deleted = ProfileStatus.deleted()
      expect(deleted.canLogin).toBe(false)
    })

    it('should identify action capability correctly', () => {
      const active = ProfileStatus.active()
      expect(active.canPerformActions).toBe(true)

      const pending = ProfileStatus.pending()
      expect(pending.canPerformActions).toBe(false)
    })
  })

  describe('status predicates', () => {
    it('should correctly identify pending status', () => {
      const status = ProfileStatus.pending()
      expect(status.isPending()).toBe(true)
      expect(status.isActive()).toBe(false)
    })

    it('should correctly identify active status', () => {
      const status = ProfileStatus.active()
      expect(status.isActive()).toBe(true)
      expect(status.isOperational()).toBe(true)
    })

    it('should correctly identify suspended status', () => {
      const status = ProfileStatus.suspended()
      expect(status.isSuspended()).toBe(true)
      expect(status.isOperational()).toBe(false)
    })

    it('should correctly identify deleted status', () => {
      const status = ProfileStatus.deleted()
      expect(status.isDeleted()).toBe(true)
      expect(status.isTerminal).toBe(true)
    })

    it('should identify needs attention correctly', () => {
      const pending = ProfileStatus.pending()
      expect(pending.needsAttention()).toBe(true)

      const onboarding = ProfileStatus.onboarding()
      expect(onboarding.needsAttention()).toBe(true)

      const active = ProfileStatus.active()
      expect(active.needsAttention()).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another status with same value', () => {
      const status1 = ProfileStatus.active()
      const status2 = ProfileStatus.active()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to status with different value', () => {
      const status1 = ProfileStatus.pending()
      const status2 = ProfileStatus.active()

      expect(status1.equals(status2)).toBe(false)
    })
  })
})

