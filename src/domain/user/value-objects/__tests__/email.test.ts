/**
 * Email Value Object Tests
 *
 * Comprehensive tests for the Email value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid emails
 * - Domain extraction works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { Email } from '../email'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('Email', () => {
  describe('create factory method', () => {
    it('should create a valid email', () => {
      const result = Email.create('test@example.com')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('test@example.com')
      }
    })

    it('should normalize email to lowercase', () => {
      const result = Email.create('TEST@EXAMPLE.COM')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('test@example.com')
      }
    })

    it('should trim whitespace', () => {
      const result = Email.create('  test@example.com  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('test@example.com')
      }
    })

    it('should reject invalid email format', () => {
      const result = Email.create('invalid-email')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('email')
      }
    })

    it('should reject email without @', () => {
      const result = Email.create('testexample.com')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject email without domain', () => {
      const result = Email.create('test@')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject email without local part', () => {
      const result = Email.create('@example.com')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject email exceeding 254 characters', () => {
      const longLocal = 'a'.repeat(65)
      const longDomain = 'b'.repeat(200)
      const longEmail = `${longLocal}@${longDomain}.com`

      const result = Email.create(longEmail)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('254 characters')
      }
    })

    it('should reject local part exceeding 64 characters', () => {
      const longLocal = 'a'.repeat(65)
      const result = Email.create(`${longLocal}@example.com`)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('64 characters')
      }
    })

    it('should reject empty string', () => {
      const result = Email.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = Email.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('domain and localPart', () => {
    it('should extract domain correctly', () => {
      const email = Email.create('test@example.com').value

      expect(email.domain).toBe('example.com')
    })

    it('should extract local part correctly', () => {
      const email = Email.create('test.user@example.com').value

      expect(email.localPart).toBe('test.user')
    })
  })

  describe('isEducational', () => {
    it('should identify .edu domain', () => {
      const email = Email.create('student@university.edu').value

      expect(email.isEducational).toBe(true)
    })

    it('should identify .edu.ng domain', () => {
      const email = Email.create('student@university.edu.ng').value

      expect(email.isEducational).toBe(true)
    })

    it('should return false for non-educational domain', () => {
      const email = Email.create('user@gmail.com').value

      expect(email.isEducational).toBe(false)
    })
  })

  describe('masked', () => {
    it('should mask email for privacy', () => {
      const email = Email.create('test@example.com').value

      const masked = email.masked()
      // Implementation keeps first and last char of local part
      expect(masked).toMatch(/^t\*\*\*t@example\.com$/)
    })

    it('should handle short local part', () => {
      const email = Email.create('ab@example.com').value

      const masked = email.masked()
      // Short local parts (<=2 chars) only keep first char
      expect(masked).toMatch(/^a\*\*\*@example\.com$/)
    })
  })

  describe('fromTrusted', () => {
    it('should create email from trusted source', () => {
      const email = Email.fromTrusted('TEST@EXAMPLE.COM')

      expect(email.value).toBe('test@example.com')
    })
  })

  describe('equality', () => {
    it('should be equal to another email with same value', () => {
      const email1 = Email.create('test@example.com').value
      const email2 = Email.create('test@example.com').value

      expect(email1.equals(email2)).toBe(true)
    })

    it('should be equal regardless of case', () => {
      const email1 = Email.create('TEST@EXAMPLE.COM').value
      const email2 = Email.create('test@example.com').value

      expect(email1.equals(email2)).toBe(true)
    })

    it('should not be equal to different email', () => {
      const email1 = Email.create('test1@example.com').value
      const email2 = Email.create('test2@example.com').value

      expect(email1.equals(email2)).toBe(false)
    })
  })
})

