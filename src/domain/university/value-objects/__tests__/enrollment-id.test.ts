/**
 * EnrollmentId Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { EnrollmentId } from '../enrollment-id'
import { Result } from '@/domain/shared/types'

describe('EnrollmentId', () => {
  const validUuid = '550e8400-e29b-41d4-a716-446655440000'
  const invalidUuid = 'not-a-valid-uuid'

  describe('create', () => {
    it('should create EnrollmentId from valid UUID', () => {
      const result = EnrollmentId.create(validUuid)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUuid)
      }
    })

    it('should fail for invalid UUID format', () => {
      const result = EnrollmentId.create(invalidUuid)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for empty string', () => {
      const result = EnrollmentId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for null value', () => {
      const result = EnrollmentId.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('generate', () => {
    it('should generate a unique EnrollmentId', () => {
      const id1 = EnrollmentId.generate()
      const id2 = EnrollmentId.generate()

      expect(id1.value).toBeDefined()
      expect(id2.value).toBeDefined()
      expect(id1.value).not.toBe(id2.value)
    })

    it('should generate valid UUID format', () => {
      const id = EnrollmentId.generate()
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

      expect(uuidRegex.test(id.value)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create EnrollmentId without validation', () => {
      const id = EnrollmentId.fromTrusted(validUuid)

      expect(id.value).toBe(validUuid)
    })
  })

  describe('fromString', () => {
    it('should create EnrollmentId from string', () => {
      const id = EnrollmentId.fromString(validUuid)

      expect(id.value).toBe(validUuid)
    })
  })

  describe('equals', () => {
    it('should return true for equal IDs', () => {
      const id1 = EnrollmentId.fromTrusted(validUuid)
      const id2 = EnrollmentId.fromTrusted(validUuid)

      expect(id1.equals(id2)).toBe(true)
    })

    it('should return false for different IDs', () => {
      const id1 = EnrollmentId.generate()
      const id2 = EnrollmentId.generate()

      expect(id1.equals(id2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the string value', () => {
      const id = EnrollmentId.fromTrusted(validUuid)

      expect(id.toString()).toBe(validUuid)
    })
  })
})
