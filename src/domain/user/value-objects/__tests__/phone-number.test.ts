/**
 * PhoneNumber Value Object Tests
 *
 * Comprehensive tests for the PhoneNumber value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid phone numbers
 * - Format conversion works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { PhoneNumber } from '../phone-number'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('PhoneNumber', () => {
  describe('create factory method', () => {
    it('should create valid phone number from international format', () => {
      const result = PhoneNumber.create('+2348012345678')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('+2348012345678')
      }
    })

    it('should create valid phone number from local format', () => {
      const result = PhoneNumber.create('08012345678')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('+2348012345678')
      }
    })

    it('should normalize phone number with spaces and dashes', () => {
      const result = PhoneNumber.create('+234 801 234 5678')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('+2348012345678')
      }
    })

    it('should reject invalid international format', () => {
      const result = PhoneNumber.create('+1234567890')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('phone')
      }
    })

    it('should reject invalid local format', () => {
      const result = PhoneNumber.create('1234567890')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject phone number with wrong length', () => {
      const result = PhoneNumber.create('+234801234567')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject empty string', () => {
      const result = PhoneNumber.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = PhoneNumber.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('format conversions', () => {
    it('should return local format correctly', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.localFormat).toBe('08012345678')
    })

    it('should return display format correctly', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.displayFormat).toBe('+234 801 234 5678')
    })

    it('should return masked format correctly', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.masked).toBe('+234 *** *** 5678')
    })

    it('should extract network prefix correctly', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.networkPrefix).toBe('801')
    })
  })

  describe('fromTrusted', () => {
    it('should create phone number from trusted source', () => {
      const phone = PhoneNumber.fromTrusted('+2348012345678')

      expect(phone.value).toBe('+2348012345678')
    })
  })

  describe('equality', () => {
    it('should be equal to another phone with same value', () => {
      const phone1 = PhoneNumber.create('+2348012345678').value
      const phone2 = PhoneNumber.create('+2348012345678').value

      expect(phone1.equals(phone2)).toBe(true)
    })

    it('should be equal regardless of input format', () => {
      const phone1 = PhoneNumber.create('+2348012345678').value
      const phone2 = PhoneNumber.create('08012345678').value

      expect(phone1.equals(phone2)).toBe(true)
    })

    it('should not be equal to different phone number', () => {
      const phone1 = PhoneNumber.create('+2348012345678').value
      const phone2 = PhoneNumber.create('+2349023456789').value

      expect(phone1.equals(phone2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return display format in toString', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.toString()).toBe('+234 801 234 5678')
    })

    it('should return E.164 format in toJSON', () => {
      const phone = PhoneNumber.create('+2348012345678').value

      expect(phone.toJSON()).toBe('+2348012345678')
    })
  })
})

