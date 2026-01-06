/**
 * CreditAmount Value Object Tests
 *
 * Comprehensive tests for the CreditAmount value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid amounts
 * - Arithmetic operations work correctly
 * - Formatting works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { CreditAmount } from '../credit-amount'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('CreditAmount', () => {
  describe('create factory method', () => {
    it('should create valid credit amount from kobo', () => {
      const result = CreditAmount.create(10000) // 100 NGN

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.kobo).toBe(10000)
        expect(result.value.naira).toBe(100)
        expect(result.value.credits).toBe(100)
      }
    })

    it('should reject negative amount', () => {
      const result = CreditAmount.create(-100)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject non-integer amount', () => {
      const result = CreditAmount.create(100.5)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromNaira', () => {
    it('should create credit amount from Naira', () => {
      const result = CreditAmount.fromNaira(100)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.naira).toBe(100)
        expect(result.value.kobo).toBe(10000)
      }
    })

    it('should round to nearest kobo', () => {
      const result = CreditAmount.fromNaira(100.555)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.kobo).toBe(10056) // Rounded
      }
    })

    it('should reject negative Naira', () => {
      const result = CreditAmount.fromNaira(-10)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromCredits', () => {
    it('should create credit amount from credits', () => {
      const result = CreditAmount.fromCredits(50)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.credits).toBe(50)
        expect(result.value.naira).toBe(50)
      }
    })
  })

  describe('zero', () => {
    it('should create zero amount', () => {
      const zero = CreditAmount.zero()

      expect(zero.isZero()).toBe(true)
      expect(zero.kobo).toBe(0)
    })
  })

  describe('arithmetic operations', () => {
    it('should add credit amounts', () => {
      const amount1 = CreditAmount.create(10000).value
      const amount2 = CreditAmount.create(5000).value

      const sum = amount1.add(amount2)

      expect(sum.kobo).toBe(15000)
    })

    it('should subtract credit amounts', () => {
      const amount1 = CreditAmount.create(10000).value
      const amount2 = CreditAmount.create(3000).value

      const result = amount1.subtract(amount2)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.kobo).toBe(7000)
      }
    })

    it('should reject subtraction resulting in negative', () => {
      const amount1 = CreditAmount.create(1000).value
      const amount2 = CreditAmount.create(2000).value

      const result = amount1.subtract(amount2)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should multiply by factor', () => {
      const amount = CreditAmount.create(10000).value

      const multiplied = amount.multiply(1.5)

      expect(multiplied.kobo).toBe(15000)
    })

    it('should throw error when multiplying by negative', () => {
      const amount = CreditAmount.create(10000).value

      expect(() => amount.multiply(-1)).toThrow()
    })
  })

  describe('comparison methods', () => {
    it('should compare amounts correctly', () => {
      const amount1 = CreditAmount.create(10000).value
      const amount2 = CreditAmount.create(5000).value

      expect(amount1.isGreaterThan(amount2)).toBe(true)
      expect(amount2.isLessThan(amount1)).toBe(true)
      expect(amount1.isGreaterThanOrEqual(amount2)).toBe(true)
    })
  })

  describe('formatting', () => {
    it('should format Naira correctly', () => {
      const amount = CreditAmount.create(10000).value

      expect(amount.formattedNaira).toContain('₦')
      expect(amount.formattedNaira).toContain('100')
    })

    it('should format credits correctly', () => {
      const amount1 = CreditAmount.create(10000).value
      expect(amount1.formattedCredits).toBe('100 credits')

      const amount2 = CreditAmount.create(100).value
      expect(amount2.formattedCredits).toBe('1 credit')
    })
  })

  describe('equality', () => {
    it('should be equal to another amount with same value', () => {
      const amount1 = CreditAmount.create(10000).value
      const amount2 = CreditAmount.create(10000).value

      expect(amount1.equals(amount2)).toBe(true)
    })

    it('should not be equal to different amount', () => {
      const amount1 = CreditAmount.create(10000).value
      const amount2 = CreditAmount.create(5000).value

      expect(amount1.equals(amount2)).toBe(false)
    })
  })
})

