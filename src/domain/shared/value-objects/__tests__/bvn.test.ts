/**
 * BVN Value Object Tests
 *
 * Comprehensive tests for the BVN value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid BVNs
 * - Masking works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { BVN } from '../bvn'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('BVN', () => {
  const validBVN = '12345678901' // 11 digits

  describe('create factory method', () => {
    it('should create valid BVN from 11 digits', () => {
      const result = BVN.create(validBVN)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validBVN)
      }
    })

    it('should trim whitespace', () => {
      const result = BVN.create(`  ${validBVN}  `)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validBVN)
      }
    })

    it('should remove spaces from BVN', () => {
      const result = BVN.create('123 456 789 01')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validBVN)
      }
    })

    it('should reject BVN with wrong length', () => {
      const result = BVN.create('1234567890') // 10 digits

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('bvn')
      }
    })

    it('should reject BVN with non-numeric characters', () => {
      const result = BVN.create('1234567890a')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject empty string', () => {
      const result = BVN.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = BVN.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create BVN from trusted source', () => {
      const bvn = BVN.fromTrusted(validBVN)

      expect(bvn.value).toBe(validBVN)
    })
  })

  describe('isValid', () => {
    it('should return true for valid BVN', () => {
      expect(BVN.isValid(validBVN)).toBe(true)
    })

    it('should return false for invalid BVN', () => {
      expect(BVN.isValid('1234567890')).toBe(false)
      expect(BVN.isValid('123456789012')).toBe(false)
      expect(BVN.isValid('abc12345678')).toBe(false)
    })
  })

  describe('masked', () => {
    it('should return masked BVN', () => {
      const bvn = BVN.create(validBVN).value

      expect(bvn.masked).toBe('*******8901')
      expect(bvn.masked).not.toContain('1234567')
    })
  })

  describe('prefix', () => {
    it('should return first 3 digits', () => {
      const bvn = BVN.create(validBVN).value

      expect(bvn.prefix).toBe('123')
    })
  })

  describe('equality', () => {
    it('should be equal to another BVN with same value', () => {
      const bvn1 = BVN.create(validBVN).value
      const bvn2 = BVN.create(validBVN).value

      expect(bvn1.equals(bvn2)).toBe(true)
    })

    it('should not be equal to different BVN', () => {
      const bvn1 = BVN.create(validBVN).value
      const bvn2 = BVN.create('98765432109').value

      expect(bvn1.equals(bvn2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return masked value in toString', () => {
      const bvn = BVN.create(validBVN).value

      expect(bvn.toString()).toBe('*******8901')
      expect(bvn.toString()).not.toContain('1234567')
    })

    it('should return masked value in toJSON', () => {
      const bvn = BVN.create(validBVN).value

      expect(bvn.toJSON()).toBe('*******8901')
    })
  })
})

