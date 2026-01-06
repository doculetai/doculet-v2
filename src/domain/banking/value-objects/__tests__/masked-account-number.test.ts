/**
 * MaskedAccountNumber Value Object Tests
 *
 * Comprehensive tests for the MaskedAccountNumber value object ensuring:
 * - Factory methods work correctly
 * - Masking logic works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { MaskedAccountNumber } from '../masked-account-number'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('MaskedAccountNumber', () => {
  describe('fromFullNumber factory method', () => {
    it('should mask full account number correctly', () => {
      const result = MaskedAccountNumber.fromFullNumber('1234567890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('7890')
        expect(result.value.display).toBe('****7890')
        expect(result.value.value).toBe('****7890')
      }
    })

    it('should handle account numbers with non-digits', () => {
      const result = MaskedAccountNumber.fromFullNumber('123-456-7890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('7890')
      }
    })

    it('should reject empty string', () => {
      const result = MaskedAccountNumber.fromFullNumber('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject null', () => {
      const result = MaskedAccountNumber.fromFullNumber(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject account number with less than 4 digits', () => {
      const result = MaskedAccountNumber.fromFullNumber('123')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should accept exactly 4 digits', () => {
      const result = MaskedAccountNumber.fromFullNumber('1234')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('1234')
      }
    })
  })

  describe('fromMasked factory method', () => {
    it('should create from already masked value', () => {
      const result = MaskedAccountNumber.fromMasked('****7890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('7890')
        expect(result.value.value).toBe('****7890')
      }
    })

    it('should reject empty string', () => {
      const result = MaskedAccountNumber.fromMasked('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = MaskedAccountNumber.fromMasked(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject masked value without 4 trailing digits', () => {
      const result = MaskedAccountNumber.fromMasked('****')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should handle different masking formats', () => {
      const result = MaskedAccountNumber.fromMasked('XXXX1234')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('1234')
      }
    })
  })

  describe('create factory method', () => {
    it('should be an alias for fromMasked', () => {
      const result = MaskedAccountNumber.create('****7890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.lastFour).toBe('7890')
      }
    })
  })

  describe('equality', () => {
    it('should be equal when last four digits match', () => {
      const masked1Result = MaskedAccountNumber.fromFullNumber('1234567890')
      const masked2Result = MaskedAccountNumber.fromFullNumber('0987657890')

      expect(Result.isOk(masked1Result)).toBe(true)
      expect(Result.isOk(masked2Result)).toBe(true)

      if (Result.isOk(masked1Result) && Result.isOk(masked2Result)) {
        expect(masked1Result.value.equals(masked2Result.value)).toBe(true)
      }
    })

    it('should not be equal when last four digits differ', () => {
      const masked1Result = MaskedAccountNumber.fromFullNumber('1234567890')
      const masked2Result = MaskedAccountNumber.fromFullNumber('0987654321')

      expect(Result.isOk(masked1Result)).toBe(true)
      expect(Result.isOk(masked2Result)).toBe(true)

      if (Result.isOk(masked1Result) && Result.isOk(masked2Result)) {
        expect(masked1Result.value.equals(masked2Result.value)).toBe(false)
      }
    })
  })

  describe('display', () => {
    it('should return masked display format', () => {
      const result = MaskedAccountNumber.fromFullNumber('1234567890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.display).toBe('****7890')
      }
    })
  })

  describe('toString and toJSON', () => {
    it('should return masked value', () => {
      const result = MaskedAccountNumber.fromFullNumber('1234567890')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.toString()).toBe('****7890')
        expect(result.value.toJSON()).toBe('****7890')
      }
    })
  })
})
