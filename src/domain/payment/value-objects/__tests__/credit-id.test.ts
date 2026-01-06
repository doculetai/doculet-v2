/**
 * CreditId Value Object Tests
 *
 * Comprehensive tests for the CreditId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid formats
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { CreditId } from '../credit-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('CreditId', () => {
  const validUserId = '123e4567-e89b-42d3-a456-426614174000'
  const validCreditId = `${validUserId}-1704067200000-001`

  describe('generate factory method', () => {
    it('should generate valid CreditId', () => {
      const creditId = CreditId.generate(validUserId)

      expect(creditId).toBeInstanceOf(CreditId)
      expect(creditId.value).toContain(validUserId)
    })

    it('should generate unique IDs', () => {
      const creditId1 = CreditId.generate(validUserId)
      const creditId2 = CreditId.generate(validUserId)

      expect(creditId1.value).not.toBe(creditId2.value)
    })

    it('should include timestamp in generated ID', () => {
      const creditId = CreditId.generate(validUserId)
      const parts = creditId.value.split('-')

      // Format: userId (5 parts) - timestamp - sequence
      expect(parts.length).toBeGreaterThanOrEqual(7)
    })
  })

  describe('create factory method', () => {
    it('should create valid CreditId from string', () => {
      const result = CreditId.create(validCreditId)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validCreditId)
      }
    })

    it('should reject empty string', () => {
      const result = CreditId.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject null', () => {
      const result = CreditId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject invalid format (too few parts)', () => {
      const result = CreditId.create('invalid-id')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create CreditId from trusted source', () => {
      const creditId = CreditId.fromTrusted(validCreditId)

      expect(creditId.value).toBe(validCreditId)
    })
  })

  describe('equality', () => {
    it('should be equal to another CreditId with same value', () => {
      const creditId1 = CreditId.fromTrusted(validCreditId)
      const creditId2 = CreditId.fromTrusted(validCreditId)

      expect(creditId1.equals(creditId2)).toBe(true)
    })

    it('should not be equal to different CreditId', () => {
      const creditId1 = CreditId.generate(validUserId)
      const creditId2 = CreditId.generate(validUserId)

      expect(creditId1.equals(creditId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return string value', () => {
      const creditId = CreditId.fromTrusted(validCreditId)

      expect(creditId.toString()).toBe(validCreditId)
      expect(creditId.toJSON()).toBe(validCreditId)
    })
  })
})
