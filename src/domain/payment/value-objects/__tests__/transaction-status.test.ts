/**
 * TransactionStatus Value Object Tests
 *
 * Comprehensive tests for the TransactionStatus value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid statuses
 * - State transitions are validated
 * - Status metadata is correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { TransactionStatus, TRANSACTION_STATUSES } from '../transaction-status'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

describe('TransactionStatus', () => {
  describe('create factory method', () => {
    it('should create valid status for all statuses', () => {
      for (const status of TRANSACTION_STATUSES) {
        const result = TransactionStatus.create(status)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(status)
        }
      }
    })

    it('should reject invalid status', () => {
      const result = TransactionStatus.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })
  })

  describe('static factory methods', () => {
    it('should create pending status', () => {
      const status = TransactionStatus.pending()
      expect(status.value).toBe('pending')
      expect(status.isPending()).toBe(true)
    })

    it('should create completed status', () => {
      const status = TransactionStatus.completed()
      expect(status.value).toBe('completed')
      expect(status.isCompleted()).toBe(true)
    })

    it('should create failed status', () => {
      const status = TransactionStatus.failed()
      expect(status.value).toBe('failed')
      expect(status.isFailed()).toBe(true)
    })

    it('should create refunded status', () => {
      const status = TransactionStatus.refunded()
      expect(status.value).toBe('refunded')
      expect(status.isRefunded()).toBe(true)
    })

    it('should create cancelled status', () => {
      const status = TransactionStatus.cancelled()
      expect(status.value).toBe('cancelled')
      expect(status.isCancelled()).toBe(true)
    })
  })

  describe('status metadata', () => {
    it('should return correct metadata for pending', () => {
      const status = TransactionStatus.pending()
      expect(status.label).toBe('Pending')
      expect(status.isTerminal).toBe(false)
      expect(status.isSuccess).toBe(false)
    })

    it('should return correct metadata for completed', () => {
      const status = TransactionStatus.completed()
      expect(status.label).toBe('Completed')
      expect(status.isTerminal).toBe(false)
      expect(status.isSuccess).toBe(true)
    })

    it('should return correct metadata for failed', () => {
      const status = TransactionStatus.failed()
      expect(status.label).toBe('Failed')
      expect(status.isTerminal).toBe(true)
      expect(status.isSuccess).toBe(false)
    })
  })

  describe('state transitions', () => {
    it('should allow valid transitions from pending', () => {
      const status = TransactionStatus.pending()
      const transitions = status.getValidTransitions()

      expect(transitions).toContain('completed')
      expect(transitions).toContain('failed')
      expect(transitions).toContain('cancelled')
    })

    it('should allow transition from pending to completed', () => {
      const status = TransactionStatus.pending()
      const target = TransactionStatus.completed()

      expect(status.canTransitionTo(target)).toBe(true)
      const result = status.transitionTo(target)
      expect(Result.isOk(result)).toBe(true)
    })

    it('should allow transition from completed to refunded', () => {
      const status = TransactionStatus.completed()
      const target = TransactionStatus.refunded()

      expect(status.canTransitionTo(target)).toBe(true)
      const result = status.transitionTo(target)
      expect(Result.isOk(result)).toBe(true)
    })

    it('should reject invalid transition from pending to refunded', () => {
      const status = TransactionStatus.pending()
      const target = TransactionStatus.refunded()

      expect(status.canTransitionTo(target)).toBe(false)
      const result = status.transitionTo(target)
      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(InvalidStateTransitionError)
      }
    })

    it('should reject transition from terminal state', () => {
      const status = TransactionStatus.failed()
      const target = TransactionStatus.completed()

      expect(status.canTransitionTo(target)).toBe(false)
      const result = status.transitionTo(target)
      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('canBeRefunded', () => {
    it('should return true for completed status', () => {
      const status = TransactionStatus.completed()
      expect(status.canBeRefunded()).toBe(true)
    })

    it('should return false for non-completed statuses', () => {
      expect(TransactionStatus.pending().canBeRefunded()).toBe(false)
      expect(TransactionStatus.failed().canBeRefunded()).toBe(false)
      expect(TransactionStatus.cancelled().canBeRefunded()).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another status with same value', () => {
      const status1 = TransactionStatus.pending()
      const status2 = TransactionStatus.pending()

      expect(status1.equals(status2)).toBe(true)
    })

    it('should not be equal to different status', () => {
      const status1 = TransactionStatus.pending()
      const status2 = TransactionStatus.completed()

      expect(status1.equals(status2)).toBe(false)
    })
  })
})

