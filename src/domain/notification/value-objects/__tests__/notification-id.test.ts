/**
 * NotificationId Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationId } from '../notification-id'

describe('NotificationId', () => {
  describe('generate', () => {
    it('should generate a unique notification ID', () => {
      const id1 = NotificationId.generate()
      const id2 = NotificationId.generate()

      expect(id1).toBeDefined()
      expect(id2).toBeDefined()
      expect(id1.value).not.toBe(id2.value)
    })

    it('should generate a valid UUID v4 format', () => {
      const id = NotificationId.generate()
      const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

      expect(uuidV4Regex.test(id.value)).toBe(true)
    })
  })

  describe('fromString', () => {
    it('should create NotificationId from valid string', () => {
      const validUuid = '550e8400-e29b-41d4-a716-446655440000'
      const id = NotificationId.fromString(validUuid)

      expect(id.value).toBe(validUuid)
    })

    it('should throw error for empty string', () => {
      expect(() => NotificationId.fromString('')).toThrow('NotificationId must be a non-empty string')
    })

    it('should throw error for null value', () => {
      expect(() => NotificationId.fromString(null as unknown as string)).toThrow(
        'NotificationId must be a non-empty string'
      )
    })

    it('should throw error for undefined value', () => {
      expect(() => NotificationId.fromString(undefined as unknown as string)).toThrow(
        'NotificationId must be a non-empty string'
      )
    })

    it('should accept non-UUID strings (for flexibility)', () => {
      const customId = 'custom-notification-id-123'
      const id = NotificationId.fromString(customId)

      expect(id.value).toBe(customId)
    })
  })

  describe('fromTrusted', () => {
    it('should create NotificationId without validation', () => {
      const trustedValue = 'trusted-value-from-database'
      const id = NotificationId.fromTrusted(trustedValue)

      expect(id.value).toBe(trustedValue)
    })

    it('should allow any string value from trusted source', () => {
      const id = NotificationId.fromTrusted('any-value')
      expect(id.value).toBe('any-value')
    })
  })

  describe('isValid', () => {
    it('should return true for valid UUID v4', () => {
      expect(NotificationId.isValid('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
      expect(NotificationId.isValid('6ba7b810-9dad-41d4-80b4-00c04fd430c8')).toBe(true)
    })

    it('should return false for invalid UUID format', () => {
      expect(NotificationId.isValid('not-a-uuid')).toBe(false)
      expect(NotificationId.isValid('550e8400-e29b-11d4-a716-446655440000')).toBe(false) // v1, not v4
      expect(NotificationId.isValid('550e8400-e29b-41d4-c716-446655440000')).toBe(false) // invalid variant
    })

    it('should return false for non-string values', () => {
      expect(NotificationId.isValid(123)).toBe(false)
      expect(NotificationId.isValid(null)).toBe(false)
      expect(NotificationId.isValid(undefined)).toBe(false)
      expect(NotificationId.isValid({})).toBe(false)
    })

    it('should return false for empty string', () => {
      expect(NotificationId.isValid('')).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal IDs', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000'
      const id1 = NotificationId.fromString(uuid)
      const id2 = NotificationId.fromString(uuid)

      expect(id1.equals(id2)).toBe(true)
    })

    it('should return false for different IDs', () => {
      const id1 = NotificationId.generate()
      const id2 = NotificationId.generate()

      expect(id1.equals(id2)).toBe(false)
    })

    it('should work with other UniqueId types', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000'
      const id1 = NotificationId.fromString(uuid)
      const otherId = { value: uuid, equals: () => false, toString: () => uuid }

      expect(id1.equals(otherId)).toBe(true)
    })
  })

  describe('toString', () => {
    it('should return the string value', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000'
      const id = NotificationId.fromString(uuid)

      expect(id.toString()).toBe(uuid)
    })
  })

  describe('toJSON', () => {
    it('should return the string value for JSON serialization', () => {
      const uuid = '550e8400-e29b-41d4-a716-446655440000'
      const id = NotificationId.fromString(uuid)

      expect(id.toJSON()).toBe(uuid)
      expect(JSON.stringify({ id })).toBe(`{"id":"${uuid}"}`)
    })
  })

  describe('immutability', () => {
    it('should not allow modification of value property', () => {
      const id = NotificationId.generate()
      const originalValue = id.value

      // Attempt to modify (TypeScript should prevent this, but runtime check)
      expect(() => {
        (id as { value: string }).value = 'new-value'
      }).toThrow()

      expect(id.value).toBe(originalValue)
    })
  })
})
