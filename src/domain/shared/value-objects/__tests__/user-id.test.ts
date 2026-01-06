/**
 * UserId Value Object Tests
 *
 * Comprehensive tests for the UserId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { UserId } from '../user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('UserId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const userId = UserId.generate()

      expect(userId).toBeInstanceOf(UserId)
      expect(UserId.isValid(userId.value)).toBe(true)
    })

    it('should generate unique IDs', () => {
      const userId1 = UserId.generate()
      const userId2 = UserId.generate()

      expect(userId1.value).not.toBe(userId2.value)
    })
  })

  describe('create factory method', () => {
    it('should create valid UserId from UUID string', () => {
      const result = UserId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID)
      }
    })

    it('should reject invalid UUID format', () => {
      const result = UserId.create('invalid-uuid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = UserId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = UserId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject non-UUID v4 format', () => {
      const result = UserId.create('123e4567-e89b-42d3-a456-42661417400') // Too short

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromString', () => {
    it('should create UserId from string', () => {
      const userId = UserId.fromString(validUUID)

      expect(userId.value).toBe(validUUID)
    })

    it('should throw error for empty string', () => {
      expect(() => UserId.fromString('')).toThrow()
    })

    it('should throw error for null', () => {
      expect(() => UserId.fromString(null as any)).toThrow()
    })
  })

  describe('fromTrusted', () => {
    it('should create UserId from trusted source', () => {
      const userId = UserId.fromTrusted(validUUID)

      expect(userId.value).toBe(validUUID)
    })
  })

  describe('isValid', () => {
    it('should return true for valid UUID v4', () => {
      expect(UserId.isValid(validUUID)).toBe(true)
    })

    it('should return false for invalid formats', () => {
      expect(UserId.isValid('invalid')).toBe(false)
      expect(UserId.isValid('123e4567-e89b-42d3-a456-42661417400')).toBe(false)
      expect(UserId.isValid('')).toBe(false)
    })

    it('should return false for non-string values', () => {
      expect(UserId.isValid(null as any)).toBe(false)
      expect(UserId.isValid(123 as any)).toBe(false)
      expect(UserId.isValid({} as any)).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another UserId with same value', () => {
      const userId1 = UserId.create(validUUID).value
      const userId2 = UserId.create(validUUID).value

      expect(userId1.equals(userId2)).toBe(true)
    })

    it('should not be equal to different UserId', () => {
      const userId1 = UserId.generate()
      const userId2 = UserId.generate()

      expect(userId1.equals(userId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const userId = UserId.create(validUUID).value

      expect(userId.toString()).toBe(validUUID)
      expect(userId.toJSON()).toBe(validUUID)
    })
  })
})

