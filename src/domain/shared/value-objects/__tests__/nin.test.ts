/**
 * NIN Value Object Tests
 *
 * Comprehensive tests for the NIN value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid NINs
 * - Masking works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { NIN } from '../nin'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('NIN', () => {
  const validNIN = '12345678901' // 11 digits

  describe('create factory method', () => {
    it('should create valid NIN from 11 digits', () => {
      const result = NIN.create(validNIN)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validNIN)
      }
    })

    it('should trim whitespace', () => {
      const result = NIN.create(`  ${validNIN}  `)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validNIN)
      }
    })

    it('should remove spaces from NIN', () => {
      const result = NIN.create('123 456 789 01')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validNIN)
      }
    })

    it('should reject NIN with wrong length', () => {
      const result = NIN.create('1234567890') // 10 digits

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('nin')
      }
    })

    it('should reject NIN with non-numeric characters', () => {
      const result = NIN.create('1234567890a')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject empty string', () => {
      const result = NIN.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = NIN.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create NIN from trusted source', () => {
      const nin = NIN.fromTrusted(validNIN)

      expect(nin.value).toBe(validNIN)
    })
  })

  describe('isValid', () => {
    it('should return true for valid NIN', () => {
      expect(NIN.isValid(validNIN)).toBe(true)
    })

    it('should return false for invalid NIN', () => {
      expect(NIN.isValid('1234567890')).toBe(false)
      expect(NIN.isValid('123456789012')).toBe(false)
      expect(NIN.isValid('abc12345678')).toBe(false)
    })
  })

  describe('masked', () => {
    it('should return masked NIN', () => {
      const nin = NIN.create(validNIN).value

      expect(nin.masked).toBe('*******8901')
      expect(nin.masked).not.toContain('1234567')
    })
  })

  describe('equality', () => {
    it('should be equal to another NIN with same value', () => {
      const nin1 = NIN.create(validNIN).value
      const nin2 = NIN.create(validNIN).value

      expect(nin1.equals(nin2)).toBe(true)
    })

    it('should not be equal to different NIN', () => {
      const nin1 = NIN.create(validNIN).value
      const nin2 = NIN.create('98765432109').value

      expect(nin1.equals(nin2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return masked value in toString', () => {
      const nin = NIN.create(validNIN).value

      expect(nin.toString()).toBe('*******8901')
      expect(nin.toString()).not.toContain('1234567')
    })

    it('should return masked value in toJSON', () => {
      const nin = NIN.create(validNIN).value

      expect(nin.toJSON()).toBe('*******8901')
    })
  })
})

