/**
 * WalletId Value Object Tests
 *
 * Comprehensive tests for the WalletId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { WalletId } from '../wallet-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('WalletId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const walletId = WalletId.generate()

      expect(walletId).toBeInstanceOf(WalletId)
      expect(walletId.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const walletId1 = WalletId.generate()
      const walletId2 = WalletId.generate()

      expect(walletId1.value).not.toBe(walletId2.value)
    })
  })

  describe('create factory method', () => {
    it('should create valid WalletId from UUID string', () => {
      const result = WalletId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID)
      }
    })

    it('should reject invalid UUID format', () => {
      const result = WalletId.create('invalid-uuid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = WalletId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = WalletId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create WalletId from trusted source', () => {
      const walletId = WalletId.fromTrusted(validUUID)

      expect(walletId.value).toBe(validUUID)
    })
  })

  describe('equality', () => {
    it('should be equal to another WalletId with same value', () => {
      const walletId1 = WalletId.create(validUUID).value
      const walletId2 = WalletId.create(validUUID).value

      expect(walletId1.equals(walletId2)).toBe(true)
    })

    it('should not be equal to different WalletId', () => {
      const walletId1 = WalletId.generate()
      const walletId2 = WalletId.generate()

      expect(walletId1.equals(walletId2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return UUID string', () => {
      const walletId = WalletId.create(validUUID).value

      expect(walletId.toString()).toBe(validUUID)
    })
  })
})
