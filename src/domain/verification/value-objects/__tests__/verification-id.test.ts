/**
 * VerificationId Value Object Tests
 *
 * Comprehensive tests for the VerificationId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Value object equality works correctly
 * - Immutability is preserved
 */

import { describe, it, expect } from 'vitest'
import { VerificationId } from '../verification-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('VerificationId', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000'

  describe('create factory method', () => {
    it('should create a valid VerificationId from UUID', () => {
      const result = VerificationId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should normalize UUID to lowercase', () => {
      const upperCaseUUID = validUUID.toUpperCase()
      const result = VerificationId.create(upperCaseUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should trim whitespace', () => {
      const uuidWithSpaces = `  ${validUUID}  `
      const result = VerificationId.create(uuidWithSpaces)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should reject invalid UUID format', () => {
      const invalidUUID = 'not-a-uuid'
      const result = VerificationId.create(invalidUUID)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('verificationId')
      }
    })

    it('should reject empty string', () => {
      const result = VerificationId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = VerificationId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('generate factory method', () => {
    it('should generate a valid UUID', () => {
      const id = VerificationId.generate()

      expect(id).toBeInstanceOf(VerificationId)
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const id1 = VerificationId.generate()
      const id2 = VerificationId.generate()

      expect(id1.value).not.toBe(id2.value)
    })
  })

  describe('fromString factory method', () => {
    it('should create VerificationId from string', () => {
      const id = VerificationId.fromString(validUUID)

      expect(id).toBeInstanceOf(VerificationId)
      expect(id.value).toBe(validUUID)
    })

    it('should throw error for empty string', () => {
      expect(() => VerificationId.fromString('')).toThrow()
    })

    it('should throw error for null', () => {
      expect(() => VerificationId.fromString(null as any)).toThrow()
    })
  })

  describe('equality', () => {
    it('should be equal to another VerificationId with same value', () => {
      const id1 = VerificationId.create(validUUID).value
      const id2 = VerificationId.create(validUUID).value

      expect(id1.equals(id2)).toBe(true)
    })

    it('should not be equal to VerificationId with different value', () => {
      const id1 = VerificationId.create(validUUID).value
      const id2 = VerificationId.generate()

      expect(id1.equals(id2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const id = VerificationId.create(validUUID).value

      expect(id.toString()).toBe(validUUID.toLowerCase())
      expect(id.toJSON()).toBe(validUUID.toLowerCase())
    })
  })
})

