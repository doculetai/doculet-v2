/**
 * BankAccountStatus Value Object Tests
 *
 * Comprehensive tests for the BankAccountStatus value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid values
 * - State transitions work correctly
 * - Predicate methods work correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { BankAccountStatus, BANK_ACCOUNT_STATUSES } from '../bank-account-status'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

describe('BankAccountStatus', () => {
  describe('create factory method', () => {
    it.each(BANK_ACCOUNT_STATUSES)('should create valid BankAccountStatus for "%s"', (status) => {
      const result = BankAccountStatus.create(status)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(status)
      }
    })

    it('should reject invalid status', () => {
      const result = BankAccountStatus.create('invalid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = BankAccountStatus.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = BankAccountStatus.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should normalize case', () => {
      const result = BankAccountStatus.create('PENDING')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('pending')
      }
    })
  })

  describe('fromString factory method', () => {
    it('should be an alias for create', () => {
      const result = BankAccountStatus.fromString('pending')

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create BankAccountStatus from trusted source', () => {
      const status = BankAccountStatus.fromTrusted('pending')

      expect(status.value).toBe('pending')
    })
  })

  describe('static factory methods', () => {
    it('should create pending status', () => {
      const status = BankAccountStatus.pending()

      expect(status.value).toBe('pending')
      expect(status.isPending()).toBe(true)
    })

    it('should create linked status', () => {
      const status = BankAccountStatus.linked()

      expect(status.value).toBe('linked')
      expect(status.isLinked()).toBe(true)
    })

    it('should create disconnected status', () => {
      const status = BankAccountStatus.disconnected()

      expect(status.value).toBe('disconnected')
      expect(status.isDisconnected()).toBe(true)
    })

    it('should create failed status', () => {
      const status = BankAccountStatus.failed()

      expect(status.value).toBe('failed')
      expect(status.isFailed()).toBe(true)
    })
  })

  describe('state transitions', () => {
    describe('from pending', () => {
      it('should allow transition to linked', () => {
        const status = BankAccountStatus.pending()

        expect(status.canTransitionTo(BankAccountStatus.linked())).toBe(true)

        const result = status.transitionTo(BankAccountStatus.linked())
        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe('linked')
        }
      })

      it('should allow transition to failed', () => {
        const status = BankAccountStatus.pending()

        expect(status.canTransitionTo(BankAccountStatus.failed())).toBe(true)
      })

      it('should allow transition to disconnected', () => {
        const status = BankAccountStatus.pending()

        expect(status.canTransitionTo(BankAccountStatus.disconnected())).toBe(true)
      })
    })

    describe('from linked', () => {
      it('should allow transition to disconnected', () => {
        const status = BankAccountStatus.linked()

        expect(status.canTransitionTo(BankAccountStatus.disconnected())).toBe(true)
      })

      it('should allow transition to failed', () => {
        const status = BankAccountStatus.linked()

        expect(status.canTransitionTo(BankAccountStatus.failed())).toBe(true)
      })

      it('should not allow transition to pending', () => {
        const status = BankAccountStatus.linked()

        expect(status.canTransitionTo(BankAccountStatus.pending())).toBe(false)

        const result = status.transitionTo(BankAccountStatus.pending())
        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(InvalidStateTransitionError)
        }
      })
    })

    describe('from disconnected', () => {
      it('should allow transition to pending (re-initiate)', () => {
        const status = BankAccountStatus.disconnected()

        expect(status.canTransitionTo(BankAccountStatus.pending())).toBe(true)
      })
    })

    describe('from failed', () => {
      it('should allow transition to pending (retry)', () => {
        const status = BankAccountStatus.failed()

        expect(status.canTransitionTo(BankAccountStatus.pending())).toBe(true)
      })

      it('should allow transition to disconnected', () => {
        const status = BankAccountStatus.failed()

        expect(status.canTransitionTo(BankAccountStatus.disconnected())).toBe(true)
      })
    })
  })

  describe('metadata', () => {
    it('should have correct metadata for pending', () => {
      const status = BankAccountStatus.pending()

      expect(status.label).toBe('Pending')
      expect(status.canFetch).toBe(false)
      expect(status.needsAction).toBe(true)
      expect(status.color).toBe('yellow')
    })

    it('should have correct metadata for linked', () => {
      const status = BankAccountStatus.linked()

      expect(status.label).toBe('Connected')
      expect(status.canFetch).toBe(true)
      expect(status.needsAction).toBe(false)
      expect(status.color).toBe('green')
    })

    it('should have correct metadata for disconnected', () => {
      const status = BankAccountStatus.disconnected()

      expect(status.label).toBe('Disconnected')
      expect(status.canFetch).toBe(false)
      expect(status.needsAction).toBe(false)
      expect(status.color).toBe('gray')
    })

    it('should have correct metadata for failed', () => {
      const status = BankAccountStatus.failed()

      expect(status.label).toBe('Failed')
      expect(status.canFetch).toBe(false)
      expect(status.needsAction).toBe(true)
      expect(status.color).toBe('red')
    })
  })

  describe('predicate methods', () => {
    it('isPending should return true only for pending', () => {
      expect(BankAccountStatus.pending().isPending()).toBe(true)
      expect(BankAccountStatus.linked().isPending()).toBe(false)
    })

    it('isLinked should return true only for linked', () => {
      expect(BankAccountStatus.linked().isLinked()).toBe(true)
      expect(BankAccountStatus.pending().isLinked()).toBe(false)
    })

    it('isDisconnected should return true only for disconnected', () => {
      expect(BankAccountStatus.disconnected().isDisconnected()).toBe(true)
      expect(BankAccountStatus.pending().isDisconnected()).toBe(false)
    })

    it('isFailed should return true only for failed', () => {
      expect(BankAccountStatus.failed().isFailed()).toBe(true)
      expect(BankAccountStatus.pending().isFailed()).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another BankAccountStatus with same value', () => {
      const status1 = BankAccountStatus.pending()
      const status2 = BankAccountStatus.pending()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to different BankAccountStatus', () => {
      const status1 = BankAccountStatus.pending()
      const status2 = BankAccountStatus.linked()

      expect(status1.equals(status2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return status string', () => {
      const status = BankAccountStatus.pending()

      expect(status.toString()).toBe('pending')
      expect(status.toJSON()).toBe('pending')
    })
  })
})
