/**
 * Money Value Object Tests
 *
 * Comprehensive tests for the Money value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid amounts
 * - Arithmetic operations work correctly
 * - Currency handling works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { Money, Currency } from '../money'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('Money', () => {
  describe('fromAmount factory method', () => {
    it('should create money from decimal amount', () => {
      const result = Money.fromAmount(100.50, 'NGN')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(100.50)
        expect(result.value.currency).toBe('NGN')
        expect(result.value.amountInSmallestUnit).toBe(10050)
      }
    })

    it('should handle zero amount', () => {
      const result = Money.fromAmount(0, 'NGN')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.isZero()).toBe(true)
      }
    })

    it('should round to nearest smallest unit', () => {
      const result = Money.fromAmount(100.555, 'NGN')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amountInSmallestUnit).toBe(10056) // Rounded
      }
    })

    it('should reject negative amount', () => {
      const result = Money.fromAmount(-10, 'NGN')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject NaN', () => {
      const result = Money.fromAmount(NaN, 'NGN')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject Infinity', () => {
      const result = Money.fromAmount(Infinity, 'NGN')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromSmallestUnit factory method', () => {
    it('should create money from smallest unit', () => {
      const result = Money.fromSmallestUnit(10050, 'NGN')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amountInSmallestUnit).toBe(10050)
        expect(result.value.amount).toBe(100.50)
      }
    })

    it('should reject non-integer smallest unit', () => {
      const result = Money.fromSmallestUnit(100.5, 'NGN')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject negative smallest unit', () => {
      const result = Money.fromSmallestUnit(-10, 'NGN')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('zero factory method', () => {
    it('should create zero amount', () => {
      const zero = Money.zero('NGN')

      expect(zero.isZero()).toBe(true)
      expect(zero.amount).toBe(0)
      expect(zero.currency).toBe('NGN')
    })
  })

  describe('add', () => {
    it('should add two money values with same currency', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(50, 'NGN').value

      const result = amount1.add(amount2)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(150)
        expect(result.value.currency).toBe('NGN')
      }
    })

    it('should reject adding different currencies', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(50, 'USD').value

      const result = amount1.add(amount2)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('currency')
      }
    })
  })

  describe('subtract', () => {
    it('should subtract two money values with same currency', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(30, 'NGN').value

      const result = amount1.subtract(amount2)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(70)
      }
    })

    it('should reject subtraction resulting in negative', () => {
      const amount1 = Money.fromAmount(50, 'NGN').value
      const amount2 = Money.fromAmount(100, 'NGN').value

      const result = amount1.subtract(amount2)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('amount')
      }
    })

    it('should reject subtracting different currencies', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(50, 'USD').value

      const result = amount1.subtract(amount2)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('multiply', () => {
    it('should multiply by factor', () => {
      const amount = Money.fromAmount(100, 'NGN').value

      const result = amount.multiply(1.5)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.amount).toBe(150)
      }
    })

    it('should reject negative factor', () => {
      const amount = Money.fromAmount(100, 'NGN').value

      const result = amount.multiply(-1)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('comparison', () => {
    it('should compare amounts correctly', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(50, 'NGN').value

      expect(amount1.isGreaterThan(amount2)).toBe(true)
      expect(amount2.isLessThan(amount1)).toBe(true)
    })

    it('should throw error when comparing different currencies', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(100, 'USD').value

      expect(() => amount1.isGreaterThan(amount2)).toThrow()
    })
  })

  describe('currency properties', () => {
    it('should return correct symbol for NGN', () => {
      const amount = Money.fromAmount(100, 'NGN').value
      expect(amount.symbol).toBe('₦')
    })

    it('should return correct symbol for USD', () => {
      const amount = Money.fromAmount(100, 'USD').value
      expect(amount.symbol).toBe('$')
    })

    it('should return correct symbol for GBP', () => {
      const amount = Money.fromAmount(100, 'GBP').value
      expect(amount.symbol).toBe('£')
    })

    it('should return correct symbol for EUR', () => {
      const amount = Money.fromAmount(100, 'EUR').value
      expect(amount.symbol).toBe('€')
    })
  })

  describe('format', () => {
    it('should format amount with currency symbol', () => {
      const amount = Money.fromAmount(1000.50, 'NGN').value

      const formatted = amount.format({ showCurrency: true })
      expect(formatted).toContain('₦')
      expect(formatted).toContain('NGN')
    })

    it('should format amount without currency code', () => {
      const amount = Money.fromAmount(1000.50, 'NGN').value

      const formatted = amount.format()
      expect(formatted).toContain('₦')
      expect(formatted).not.toContain('NGN')
    })
  })

  describe('equality', () => {
    it('should be equal to another money with same amount and currency', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(100, 'NGN').value

      expect(amount1.equals(amount2)).toBe(true)
    })

    it('should not be equal to money with different amount', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(200, 'NGN').value

      expect(amount1.equals(amount2)).toBe(false)
    })

    it('should not be equal to money with different currency', () => {
      const amount1 = Money.fromAmount(100, 'NGN').value
      const amount2 = Money.fromAmount(100, 'USD').value

      expect(amount1.equals(amount2)).toBe(false)
    })
  })

  describe('toJSON', () => {
    it('should return correct JSON structure', () => {
      const amount = Money.fromAmount(100.50, 'NGN').value
      const json = amount.toJSON()

      expect(json).toHaveProperty('amount')
      expect(json).toHaveProperty('currency')
      expect(json).toHaveProperty('amountInSmallestUnit')
      expect(json.amount).toBe(100.50)
      expect(json.currency).toBe('NGN')
      expect(json.amountInSmallestUnit).toBe(10050)
    })
  })
})

