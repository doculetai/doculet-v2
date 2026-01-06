/**
 * StudentId Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { StudentId } from '../student-id'
import { Result } from '@/domain/shared/types'

describe('StudentId', () => {
  const validUuid = '550e8400-e29b-41d4-a716-446655440000'
  const invalidUuid = 'not-a-valid-uuid'

  describe('create', () => {
    it('should create StudentId from valid UUID', () => {
      const result = StudentId.create(validUuid)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUuid)
      }
    })

    it('should normalize UUID to lowercase', () => {
      const upperCaseUuid = '550E8400-E29B-41D4-A716-446655440000'
      const result = StudentId.create(upperCaseUuid)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUuid)
      }
    })

    it('should trim whitespace from UUID', () => {
      const result = StudentId.create(`  ${validUuid}  `)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUuid)
      }
    })

    it('should fail for invalid UUID format', () => {
      const result = StudentId.create(invalidUuid)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('valid UUID')
      }
    })

    it('should fail for empty string', () => {
      const result = StudentId.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('required')
      }
    })

    it('should fail for null value', () => {
      const result = StudentId.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for undefined value', () => {
      const result = StudentId.create(undefined as unknown as string)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromTrusted', () => {
    it('should create StudentId without validation', () => {
      const id = StudentId.fromTrusted(validUuid)

      expect(id.value).toBe(validUuid)
    })

    it('should allow any string value from trusted source', () => {
      const trustedValue = 'trusted-value-from-database'
      const id = StudentId.fromTrusted(trustedValue)

      expect(id.value).toBe(trustedValue)
    })
  })

  describe('equals', () => {
    it('should return true for equal IDs', () => {
      const id1 = StudentId.fromTrusted(validUuid)
      const id2 = StudentId.fromTrusted(validUuid)

      expect(id1.equals(id2)).toBe(true)
    })

    it('should return false for different IDs', () => {
      const id1 = StudentId.fromTrusted(validUuid)
      const id2 = StudentId.fromTrusted('660e8400-e29b-41d4-a716-446655440001')

      expect(id1.equals(id2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the string value', () => {
      const id = StudentId.fromTrusted(validUuid)

      expect(id.toString()).toBe(validUuid)
    })
  })

  describe('toJSON', () => {
    it('should return the string value for JSON serialization', () => {
      const id = StudentId.fromTrusted(validUuid)

      expect(id.toJSON()).toBe(validUuid)
      expect(JSON.stringify({ id })).toBe(`{"id":"${validUuid}"}`)
    })
  })
})
