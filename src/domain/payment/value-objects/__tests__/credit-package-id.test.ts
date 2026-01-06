/**
 * CreditPackageId Value Object Tests
 *
 * Comprehensive tests for the CreditPackageId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { CreditPackageId } from '../credit-package-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('CreditPackageId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const packageId = CreditPackageId.generate()

      expect(packageId).toBeInstanceOf(CreditPackageId)
      expect(packageId.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const packageId1 = CreditPackageId.generate()
      const packageId2 = CreditPackageId.generate()

      expect(packageId1.value).not.toBe(packageId2.value)
    })
  })

  describe('create factory method', () => {
    it('should create valid CreditPackageId from UUID string', () => {
      const result = CreditPackageId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID)
      }
    })

    it('should reject invalid UUID format', () => {
      const result = CreditPackageId.create('invalid-uuid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = CreditPackageId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = CreditPackageId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create CreditPackageId from trusted source', () => {
      const packageId = CreditPackageId.fromTrusted(validUUID)

      expect(packageId.value).toBe(validUUID)
    })
  })

  describe('equality', () => {
    it('should be equal to another CreditPackageId with same value', () => {
      const packageId1 = CreditPackageId.create(validUUID).value
      const packageId2 = CreditPackageId.create(validUUID).value

      expect(packageId1.equals(packageId2)).toBe(true)
    })

    it('should not be equal to different CreditPackageId', () => {
      const packageId1 = CreditPackageId.generate()
      const packageId2 = CreditPackageId.generate()

      expect(packageId1.equals(packageId2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const packageId = CreditPackageId.create(validUUID).value

      expect(packageId.toString()).toBe(validUUID)
      expect(packageId.toJSON()).toBe(validUUID)
    })
  })
})
