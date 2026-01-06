/**
 * BankStatementId Value Object Tests
 *
 * Comprehensive tests for the BankStatementId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { BankStatementId } from '../bank-statement-id'

describe('BankStatementId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const bankStatementId = BankStatementId.generate()

      expect(bankStatementId).toBeInstanceOf(BankStatementId)
      expect(BankStatementId.isValid(bankStatementId.value)).toBe(true)
    })

    it('should generate unique IDs', () => {
      const bankStatementId1 = BankStatementId.generate()
      const bankStatementId2 = BankStatementId.generate()

      expect(bankStatementId1.value).not.toBe(bankStatementId2.value)
    })
  })

  describe('fromString factory method', () => {
    it('should create valid BankStatementId from string', () => {
      const bankStatementId = BankStatementId.fromString(validUUID)

      expect(bankStatementId.value).toBe(validUUID)
    })

    it('should throw error for empty string', () => {
      expect(() => BankStatementId.fromString('')).toThrow()
    })

    it('should throw error for null', () => {
      expect(() => BankStatementId.fromString(null as any)).toThrow()
    })
  })

  describe('fromTrusted', () => {
    it('should create BankStatementId from trusted source', () => {
      const bankStatementId = BankStatementId.fromTrusted(validUUID)

      expect(bankStatementId.value).toBe(validUUID)
    })
  })

  describe('isValid', () => {
    it('should return true for valid UUID v4', () => {
      expect(BankStatementId.isValid(validUUID)).toBe(true)
    })

    it('should return false for invalid formats', () => {
      expect(BankStatementId.isValid('invalid')).toBe(false)
      expect(BankStatementId.isValid('123e4567-e89b-42d3-a456-42661417400')).toBe(false)
      expect(BankStatementId.isValid('')).toBe(false)
    })

    it('should return false for non-string values', () => {
      expect(BankStatementId.isValid(null as any)).toBe(false)
      expect(BankStatementId.isValid(123 as any)).toBe(false)
      expect(BankStatementId.isValid({} as any)).toBe(false)
    })
  })

  describe('equality', () => {
    it('should be equal to another BankStatementId with same value', () => {
      const bankStatementId1 = BankStatementId.fromString(validUUID)
      const bankStatementId2 = BankStatementId.fromString(validUUID)

      expect(bankStatementId1.equals(bankStatementId2)).toBe(true)
    })

    it('should not be equal to different BankStatementId', () => {
      const bankStatementId1 = BankStatementId.generate()
      const bankStatementId2 = BankStatementId.generate()

      expect(bankStatementId1.equals(bankStatementId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const bankStatementId = BankStatementId.fromString(validUUID)

      expect(bankStatementId.toString()).toBe(validUUID)
      expect(bankStatementId.toJSON()).toBe(validUUID)
    })
  })
})
