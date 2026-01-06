/**
 * MonoAccountId Value Object Tests
 *
 * Comprehensive tests for the MonoAccountId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid values
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { MonoAccountId } from '../mono-account-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('MonoAccountId', () => {
  // Mono account IDs are alphanumeric strings between 10-50 characters
  const validMonoId = 'mono_account_abc123456'

  describe('create factory method', () => {
    it('should create valid MonoAccountId', () => {
      const result = MonoAccountId.create(validMonoId)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validMonoId)
      }
    })

    it('should reject empty string', () => {
      const result = MonoAccountId.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject null', () => {
      const result = MonoAccountId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject too short string (less than 10 chars)', () => {
      const result = MonoAccountId.create('short')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject too long string (more than 50 chars)', () => {
      const result = MonoAccountId.create('a'.repeat(51))

      expect(Result.isErr(result)).toBe(true)
    })

    it('should accept minimum length (10 chars)', () => {
      const result = MonoAccountId.create('a'.repeat(10))

      expect(Result.isOk(result)).toBe(true)
    })

    it('should accept maximum length (50 chars)', () => {
      const result = MonoAccountId.create('a'.repeat(50))

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('fromString factory method', () => {
    it('should create MonoAccountId from valid string', () => {
      const monoAccountId = MonoAccountId.fromString(validMonoId)

      expect(monoAccountId.value).toBe(validMonoId)
    })

    it('should throw error for invalid string', () => {
      expect(() => MonoAccountId.fromString('short')).toThrow()
    })
  })

  describe('fromTrusted', () => {
    it('should create MonoAccountId from trusted source', () => {
      const monoAccountId = MonoAccountId.fromTrusted(validMonoId)

      expect(monoAccountId.value).toBe(validMonoId)
    })
  })

  describe('isValid', () => {
    it('should return true for valid Mono account ID', () => {
      expect(MonoAccountId.isValid(validMonoId)).toBe(true)
    })

    it('should return false for too short strings', () => {
      expect(MonoAccountId.isValid('short')).toBe(false)
    })

    it('should return false for too long strings', () => {
      expect(MonoAccountId.isValid('a'.repeat(51))).toBe(false)
    })

    it('should return false for non-string values', () => {
      expect(MonoAccountId.isValid(null as any)).toBe(false)
      expect(MonoAccountId.isValid(123 as any)).toBe(false)
      expect(MonoAccountId.isValid({} as any)).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another MonoAccountId with same value', () => {
      const monoAccountId1 = MonoAccountId.fromTrusted(validMonoId)
      const monoAccountId2 = MonoAccountId.fromTrusted(validMonoId)

      expect(monoAccountId1.equals(monoAccountId2)).toBe(true)
    })

    it('should not be equal to different MonoAccountId', () => {
      const monoAccountId1 = MonoAccountId.fromTrusted('mono_account_abc1')
      const monoAccountId2 = MonoAccountId.fromTrusted('mono_account_abc2')

      expect(monoAccountId1.equals(monoAccountId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return ID string', () => {
      const monoAccountId = MonoAccountId.fromTrusted(validMonoId)

      expect(monoAccountId.toString()).toBe(validMonoId)
      expect(monoAccountId.toJSON()).toBe(validMonoId)
    })
  })
})
