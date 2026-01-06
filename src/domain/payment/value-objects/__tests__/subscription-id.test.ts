/**
 * SubscriptionId Value Object Tests
 *
 * Comprehensive tests for the SubscriptionId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Generation works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect } from 'vitest'
import { SubscriptionId } from '../subscription-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('SubscriptionId', () => {
  const validUUID = '123e4567-e89b-42d3-a456-426614174000'

  describe('generate factory method', () => {
    it('should generate valid UUID', () => {
      const subscriptionId = SubscriptionId.generate()

      expect(subscriptionId).toBeInstanceOf(SubscriptionId)
      expect(subscriptionId.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const subscriptionId1 = SubscriptionId.generate()
      const subscriptionId2 = SubscriptionId.generate()

      expect(subscriptionId1.value).not.toBe(subscriptionId2.value)
    })
  })

  describe('create factory method', () => {
    it('should create valid SubscriptionId from UUID string', () => {
      const result = SubscriptionId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID)
      }
    })

    it('should reject invalid UUID format', () => {
      const result = SubscriptionId.create('invalid-uuid')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
      }
    })

    it('should reject empty string', () => {
      const result = SubscriptionId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = SubscriptionId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create SubscriptionId from trusted source', () => {
      const subscriptionId = SubscriptionId.fromTrusted(validUUID)

      expect(subscriptionId.value).toBe(validUUID)
    })
  })

  describe('equality', () => {
    it('should be equal to another SubscriptionId with same value', () => {
      const subscriptionId1 = SubscriptionId.create(validUUID).value
      const subscriptionId2 = SubscriptionId.create(validUUID).value

      expect(subscriptionId1.equals(subscriptionId2)).toBe(true)
    })

    it('should not be equal to different SubscriptionId', () => {
      const subscriptionId1 = SubscriptionId.generate()
      const subscriptionId2 = SubscriptionId.generate()

      expect(subscriptionId1.equals(subscriptionId2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return UUID string', () => {
      const subscriptionId = SubscriptionId.create(validUUID).value

      expect(subscriptionId.toString()).toBe(validUUID)
    })
  })
})
