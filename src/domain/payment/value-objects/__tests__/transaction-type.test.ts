/**
 * TransactionType Value Object Tests
 *
 * Comprehensive tests for the TransactionType value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid types
 * - Type metadata is correct
 * - Balance and available credit effects are correct
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { TransactionType, TRANSACTION_TYPES } from '../transaction-type'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('TransactionType', () => {
  describe('create factory method', () => {
    it('should create valid type for all types', () => {
      for (const type of TRANSACTION_TYPES) {
        const result = TransactionType.create(type)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.value).toBe(type)
        }
      }
    })

    it('should reject invalid type', () => {
      const result = TransactionType.create('invalid' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })
  })

  describe('static factory methods', () => {
    it('should create credit type', () => {
      const type = TransactionType.credit()
      expect(type.value).toBe('credit')
      expect(type.isCredit()).toBe(true)
    })

    it('should create debit type', () => {
      const type = TransactionType.debit()
      expect(type.value).toBe('debit')
      expect(type.isDebit()).toBe(true)
    })

    it('should create reserve type', () => {
      const type = TransactionType.reserve()
      expect(type.value).toBe('reserve')
      expect(type.isReserve()).toBe(true)
    })

    it('should create release type', () => {
      const type = TransactionType.release()
      expect(type.value).toBe('release')
      expect(type.isRelease()).toBe(true)
    })
  })

  describe('balance effects', () => {
    it('should correctly identify credit increases balance', () => {
      const type = TransactionType.credit()
      expect(type.increasesBalance()).toBe(true)
      expect(type.affectsBalance).toBe('increase')
    })

    it('should correctly identify debit decreases balance', () => {
      const type = TransactionType.debit()
      expect(type.decreasesBalance()).toBe(true)
      expect(type.affectsBalance).toBe('decrease')
    })

    it('should correctly identify reserve does not affect balance', () => {
      const type = TransactionType.reserve()
      expect(type.affectsBalance).toBe('none')
    })

    it('should correctly identify release does not affect balance', () => {
      const type = TransactionType.release()
      expect(type.affectsBalance).toBe('none')
    })
  })

  describe('available credit effects', () => {
    it('should correctly identify credit increases available', () => {
      const type = TransactionType.credit()
      expect(type.increasesAvailable()).toBe(true)
      expect(type.affectsAvailable).toBe('increase')
    })

    it('should correctly identify debit decreases available', () => {
      const type = TransactionType.debit()
      expect(type.decreasesAvailable()).toBe(true)
      expect(type.affectsAvailable).toBe('decrease')
    })

    it('should correctly identify reserve decreases available', () => {
      const type = TransactionType.reserve()
      expect(type.decreasesAvailable()).toBe(true)
      expect(type.affectsAvailable).toBe('decrease')
    })

    it('should correctly identify release increases available', () => {
      const type = TransactionType.release()
      expect(type.increasesAvailable()).toBe(true)
      expect(type.affectsAvailable).toBe('increase')
    })
  })

  describe('type queries', () => {
    it('should correctly identify credit type', () => {
      const type = TransactionType.credit()
      expect(type.isCredit()).toBe(true)
      expect(type.isDebit()).toBe(false)
      expect(type.isReserve()).toBe(false)
      expect(type.isRelease()).toBe(false)
    })

    it('should correctly identify debit type', () => {
      const type = TransactionType.debit()
      expect(type.isCredit()).toBe(false)
      expect(type.isDebit()).toBe(true)
      expect(type.isReserve()).toBe(false)
      expect(type.isRelease()).toBe(false)
    })
  })

  describe('metadata', () => {
    it('should return correct label and description', () => {
      const credit = TransactionType.credit()
      expect(credit.label).toBe('Credit')
      expect(credit.description).toBe('Credits added to wallet')

      const debit = TransactionType.debit()
      expect(debit.label).toBe('Debit')
      expect(debit.description).toBe('Credits removed from wallet')
    })
  })

  describe('equality', () => {
    it('should be equal to another type with same value', () => {
      const type1 = TransactionType.credit()
      const type2 = TransactionType.credit()

      expect(type1.equals(type2)).toBe(true)
    })

    it('should not be equal to different type', () => {
      const type1 = TransactionType.credit()
      const type2 = TransactionType.debit()

      expect(type1.equals(type2)).toBe(false)
    })
  })
})

