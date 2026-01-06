/**
 * CreditStatus Value Object Tests
 *
 * Comprehensive tests for the CreditStatusVO value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid values
 * - State transitions work correctly
 * - Predicate methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { CreditStatusVO, type CreditStatus } from '../credit-status'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

describe('CreditStatusVO', () => {
  const validStatuses: CreditStatus[] = ['active', 'consumed', 'expired', 'cancelled']

  describe('create factory method', () => {
    it.each(validStatuses)('should create valid CreditStatusVO for "%s"', (status) => {
      const result = CreditStatusVO.create(status)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(status)
      }
    })

    it('should reject invalid status', () => {
      const result = CreditStatusVO.create('invalid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = CreditStatusVO.create('')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create CreditStatusVO from trusted source', () => {
      const status = CreditStatusVO.fromTrusted('active')

      expect(status.value).toBe('active')
    })
  })

  describe('static factory methods', () => {
    it('should create active status', () => {
      const status = CreditStatusVO.active()

      expect(status.value).toBe('active')
      expect(status.isActive()).toBe(true)
    })

    it('should create consumed status', () => {
      const status = CreditStatusVO.consumed()

      expect(status.value).toBe('consumed')
      expect(status.isConsumed()).toBe(true)
    })

    it('should create expired status', () => {
      const status = CreditStatusVO.expired()

      expect(status.value).toBe('expired')
      expect(status.isExpired()).toBe(true)
    })

    it('should create cancelled status', () => {
      const status = CreditStatusVO.cancelled()

      expect(status.value).toBe('cancelled')
      expect(status.isCancelled()).toBe(true)
    })
  })

  describe('state transitions', () => {
    describe('from active', () => {
      it('should allow transition to consumed', () => {
        const status = CreditStatusVO.active()

        expect(status.canTransitionTo('consumed')).toBe(true)

        const result = status.transitionTo('consumed')
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe('consumed')
        }
      })

      it('should allow transition to expired', () => {
        const status = CreditStatusVO.active()

        expect(status.canTransitionTo('expired')).toBe(true)
      })

      it('should allow transition to cancelled', () => {
        const status = CreditStatusVO.active()

        expect(status.canTransitionTo('cancelled')).toBe(true)
      })
    })

    describe('from consumed (terminal)', () => {
      it('should not allow any transitions', () => {
        const status = CreditStatusVO.consumed()

        expect(status.canTransitionTo('active')).toBe(false)
        expect(status.canTransitionTo('expired')).toBe(false)
        expect(status.canTransitionTo('cancelled')).toBe(false)

        const result = status.transitionTo('active')
        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidStateTransitionError)
        }
      })
    })

    describe('from expired (terminal)', () => {
      it('should not allow any transitions', () => {
        const status = CreditStatusVO.expired()

        expect(status.canTransitionTo('active')).toBe(false)
        expect(status.canTransitionTo('consumed')).toBe(false)
        expect(status.canTransitionTo('cancelled')).toBe(false)
      })
    })

    describe('from cancelled (terminal)', () => {
      it('should not allow any transitions', () => {
        const status = CreditStatusVO.cancelled()

        expect(status.canTransitionTo('active')).toBe(false)
        expect(status.canTransitionTo('consumed')).toBe(false)
        expect(status.canTransitionTo('expired')).toBe(false)
      })
    })
  })

  describe('predicate methods', () => {
    it('isActive should return true only for active', () => {
      expect(CreditStatusVO.active().isActive()).toBe(true)
      expect(CreditStatusVO.consumed().isActive()).toBe(false)
    })

    it('isConsumed should return true only for consumed', () => {
      expect(CreditStatusVO.consumed().isConsumed()).toBe(true)
      expect(CreditStatusVO.active().isConsumed()).toBe(false)
    })

    it('isExpired should return true only for expired', () => {
      expect(CreditStatusVO.expired().isExpired()).toBe(true)
      expect(CreditStatusVO.active().isExpired()).toBe(false)
    })

    it('isCancelled should return true only for cancelled', () => {
      expect(CreditStatusVO.cancelled().isCancelled()).toBe(true)
      expect(CreditStatusVO.active().isCancelled()).toBe(false)
    })

    it('isTerminal should return true for consumed, expired, cancelled', () => {
      expect(CreditStatusVO.active().isTerminal()).toBe(false)
      expect(CreditStatusVO.consumed().isTerminal()).toBe(true)
      expect(CreditStatusVO.expired().isTerminal()).toBe(true)
      expect(CreditStatusVO.cancelled().isTerminal()).toBe(true)
    })
  })

  describe('equality', () => {
    it('should be equal to another CreditStatusVO with same value', () => {
      const status1 = CreditStatusVO.active()
      const status2 = CreditStatusVO.active()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to different CreditStatusVO', () => {
      const status1 = CreditStatusVO.active()
      const status2 = CreditStatusVO.consumed()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return status string', () => {
      const status = CreditStatusVO.active()

      expect(status.toString()).toBe('active')
      expect(status.toJSON()).toBe('active')
    })
  })
})
