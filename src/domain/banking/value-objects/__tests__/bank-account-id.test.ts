/**
 * BankAccountId Value Object Tests
 *
 * Comprehensive tests for the BankAccountId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { BankAccountId } from '../bank-account-id'

describe('BankAccountId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const bankAccountId = BankAccountId.generate()

      expect(bankAccountId).toBeInstanceOf(BankAccountId)
      expect(BankAccountId.isValid(bankAccountId.value)).toBe(true)
    })

    it('should generate unique IDs', () => {
      const bankAccountId1 = BankAccountId.generate()
      const bankAccountId2 = BankAccountId.generate()

      expect(bankAccountId1.value).not.toBe(bankAccountId2.value)
    })
  })

  describe('fromString factory method', () => {
    it('should create valid BankAccountId from string', () => {
      const bankAccountId = BankAccountId.fromString(validUUID)

      expect(bankAccountId.value).toBe(validUUID)
    })

    it('should throw error for empty string', () => {
      expect(() => BankAccountId.fromString('')).toThrow()
    })

    it('should throw error for null', () => {
      expect(() => BankAccountId.fromString(null as any)).toThrow()
    })
  })

  describe('fromTrusted', () => {
    it('should create BankAccountId from trusted source', () => {
      const bankAccountId = BankAccountId.fromTrusted(validUUID)

      expect(bankAccountId.value).toBe(validUUID)
    })
  })

  describe('isValid', () => {
    it('should return true for valid UUID v4', () => {
      expect(BankAccountId.isValid(validUUID)).toBe(true)
    })

    it('should return false for invalid formats', () => {
      expect(BankAccountId.isValid('invalid')).toBe(false)
      expect(BankAccountId.isValid('123e4567-e89b-42d3-a456-42661417400')).toBe(false)
      expect(BankAccountId.isValid('')).toBe(false)
    })

    it('should return false for non-string values', () => {
      expect(BankAccountId.isValid(null as any)).toBe(false)
      expect(BankAccountId.isValid(123 as any)).toBe(false)
      expect(BankAccountId.isValid({} as any)).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another BankAccountId with same value', () => {
      const bankAccountId1 = BankAccountId.fromString(validUUID)
      const bankAccountId2 = BankAccountId.fromString(validUUID)

      expect(bankAccountId1.equals(bankAccountId2)).toBe(true)
    })

    it('should not be equal to different BankAccountId', () => {
      const bankAccountId1 = BankAccountId.generate()
      const bankAccountId2 = BankAccountId.generate()

      expect(bankAccountId1.equals(bankAccountId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const bankAccountId = BankAccountId.fromString(validUUID)

      expect(bankAccountId.toString()).toBe(validUUID)
      expect(bankAccountId.toJSON()).toBe(validUUID)
    })
  })
})
