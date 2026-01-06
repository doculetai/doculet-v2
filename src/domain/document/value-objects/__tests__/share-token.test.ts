/**
 * ShareToken Value Object Tests
 *
 * Comprehensive tests for the ShareToken value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid tokens
 * - Token generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { ShareToken } from '../share-token'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('ShareToken', () => {
  const validToken = 'A'.repeat(32) // 32 alphanumeric characters

  describe('create factory method', () => {
    it('should create valid token from string', () => {
      const result = ShareToken.create(validToken)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validToken)
      }
    })

    it('should accept alphanumeric characters', () => {
      // Token must be exactly 32 alphanumeric characters
      const alphanumericToken = 'AbC123XyZ456DeF789GhI012JkL345Mn'
      const result = ShareToken.create(alphanumericToken)

      expect(Result.isOk(result)).toBe(true)
    })

    it('should trim whitespace', () => {
      const tokenWithSpaces = `  ${validToken}  `
      const result = ShareToken.create(tokenWithSpaces)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validToken)
      }
    })

    it('should reject token with wrong length', () => {
      const shortToken = 'A'.repeat(31)
      const result = ShareToken.create(shortToken)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('token')
      }
    })

    it('should reject token with invalid characters', () => {
      const invalidToken = 'A'.repeat(31) + '-'
      const result = ShareToken.create(invalidToken)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject empty string', () => {
      const result = ShareToken.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = ShareToken.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('generate factory method', () => {
    it('should generate a valid token', () => {
      const token = ShareToken.generate()

      expect(token).toBeInstanceOf(ShareToken)
      expect(token.value).toHaveLength(32)
      expect(token.value).toMatch(/^[A-Za-z0-9]{32}$/)
    })

    it('should generate unique tokens', () => {
      const token1 = ShareToken.generate()
      const token2 = ShareToken.generate()

      expect(token1.value).not.toBe(token2.value)
    })
  })

  describe('shortened', () => {
    it('should return shortened version', () => {
      const token = ShareToken.create(validToken).value

      const shortened = token.shortened
      // Format is "XXXXXX..." = 6 chars + 3 dots = 9 chars
      expect(shortened).toHaveLength(9)
      expect(shortened).toContain('...')
      expect(shortened.startsWith(validToken.slice(0, 6))).toBe(true)
    })
  })

  describe('toUrl', () => {
    it('should build share URL correctly', () => {
      const token = ShareToken.create(validToken).value

      const url = token.toUrl('https://doculet.dev')
      expect(url).toBe(`https://doculet.dev/share/${validToken}`)
    })

    it('should handle base URL with trailing slash', () => {
      const token = ShareToken.create(validToken).value

      const url = token.toUrl('https://doculet.dev/')
      expect(url).toBe(`https://doculet.dev/share/${validToken}`)
    })
  })

  describe('equality', () => {
    it('should be equal to another token with same value', () => {
      const token1 = ShareToken.create(validToken).value
      const token2 = ShareToken.create(validToken).value

      expect(token1.equals(token2)).toBe(true)
    })

    it('should not be equal to token with different value', () => {
      const token1 = ShareToken.create(validToken).value
      const token2 = ShareToken.generate()

      expect(token1.equals(token2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return token string', () => {
      const token = ShareToken.create(validToken).value

      expect(token.toString()).toBe(validToken)
      expect(token.toJSON()).toBe(validToken)
    })
  })
})

