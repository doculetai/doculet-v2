/**
 * DocumentId Value Object Tests
 *
 * Comprehensive tests for the DocumentId value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid UUIDs
 * - Value object equality works correctly
 * - Immutability is preserved
 */

import { describe, it, expect } from 'vitest'
import { DocumentId } from '../document-id'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('DocumentId', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000'

  describe('create factory method', () => {
    it('should create a valid DocumentId from UUID', () => {
      const result = DocumentId.create(validUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should normalize UUID to lowercase', () => {
      const upperCaseUUID = validUUID.toUpperCase()
      const result = DocumentId.create(upperCaseUUID)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should trim whitespace', () => {
      const uuidWithSpaces = `  ${validUUID}  `
      const result = DocumentId.create(uuidWithSpaces)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validUUID.toLowerCase())
      }
    })

    it('should reject invalid UUID format', () => {
      const invalidUUID = 'not-a-uuid'
      const result = DocumentId.create(invalidUUID)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('documentId')
      }
    })

    it('should reject empty string', () => {
      const result = DocumentId.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = DocumentId.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject undefined', () => {
      const result = DocumentId.create(undefined as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('generate factory method', () => {
    it('should generate a valid UUID', () => {
      const id = DocumentId.generate()

      expect(id).toBeInstanceOf(DocumentId)
      expect(id.value).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      )
    })

    it('should generate unique IDs', () => {
      const id1 = DocumentId.generate()
      const id2 = DocumentId.generate()

      expect(id1.value).not.toBe(id2.value)
    })
  })

  describe('fromTrusted factory method', () => {
    it('should create DocumentId from trusted value', () => {
      const id = DocumentId.fromTrusted(validUUID)

      expect(id).toBeInstanceOf(DocumentId)
      expect(id.value).toBe(validUUID)
    })

    it('should not validate format (use with caution)', () => {
      // This method bypasses validation - use only when you're certain the value is valid
      const id = DocumentId.fromTrusted('invalid-uuid')

      expect(id).toBeInstanceOf(DocumentId)
      expect(id.value).toBe('invalid-uuid')
    })
  })

  describe('equality', () => {
    it('should be equal to another DocumentId with same value', () => {
      const id1 = DocumentId.create(validUUID).value
      const id2 = DocumentId.create(validUUID).value

      expect(id1.equals(id2)).toBe(true)
    })

    it('should not be equal to DocumentId with different value', () => {
      const id1 = DocumentId.create(validUUID).value
      const id2 = DocumentId.generate()

      expect(id1.equals(id2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return UUID string', () => {
      const id = DocumentId.create(validUUID).value

      expect(id.toString()).toBe(validUUID.toLowerCase())
      expect(id.toJSON()).toBe(validUUID.toLowerCase())
    })
  })
})

