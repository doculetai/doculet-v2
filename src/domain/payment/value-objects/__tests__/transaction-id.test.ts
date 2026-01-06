/**
 * TransactionId Value Object Tests
 *
 * Comprehensive tests for the TransactionId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { TransactionId } from '../transaction-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('TransactionId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const transactionId = TransactionId.generate()

      expect(transactionId).toBeInstanceOf(TransactionId)
      expect(transactionId.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const transactionId1 = TransactionId.generate()
      const transactionId2 = TransactionId.generate()

      expect(transactionId1.value).not.toBe(transactionId2.value)
    })
  })

  describe('create factory method', () => {
    it('should create valid TransactionId from UUID string', () => {
      const result = TransactionId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID)
      }
    })

    it('should reject invalid UUID format', () => {
      const result = TransactionId.create('invalid-uuid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = TransactionId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = TransactionId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create TransactionId from trusted source', () => {
      const transactionId = TransactionId.fromTrusted(validUUID)

      expect(transactionId.value).toBe(validUUID)
    })
  })

  describe('equality', () => {
    it('should be equal to another TransactionId with same value', () => {
      const transactionId1 = TransactionId.create(validUUID).value
      const transactionId2 = TransactionId.create(validUUID).value

      expect(transactionId1.equals(transactionId2)).toBe(true)
    })

    it('should not be equal to different TransactionId', () => {
      const transactionId1 = TransactionId.generate()
      const transactionId2 = TransactionId.generate()

      expect(transactionId1.equals(transactionId2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return UUID string', () => {
      const transactionId = TransactionId.create(validUUID).value

      expect(transactionId.toString()).toBe(validUUID)
    })
  })
})
