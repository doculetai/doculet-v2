/**
 * FileHash Value Object Tests
 *
 * Comprehensive tests for the FileHash value object ensuring:
 * - Factory methods work correctly
 * - Validation logic rejects invalid hashes
 * - Hash verification works correctly
 * - Value object equality works correctly
 */

import { describe, it, expect, vi } from 'vitest'
import { FileHash, HASH_ALGORITHMS } from '../file-hash'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

describe('FileHash', () => {
  const validSHA256Hash = 'a'.repeat(64) // 64 hex chars for SHA-256
  const validSHA384Hash = 'b'.repeat(96) // 96 hex chars for SHA-384
  const validSHA512Hash = 'c'.repeat(128) // 128 hex chars for SHA-512

  describe('create factory method', () => {
    it('should create valid SHA-256 hash', () => {
      const result = FileHash.create(validSHA256Hash, 'sha256')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validSHA256Hash.toLowerCase())
        expect(result.value.algorithm).toBe('sha256')
      }
    })

    it('should create valid SHA-384 hash', () => {
      const result = FileHash.create(validSHA384Hash, 'sha384')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.algorithm).toBe('sha384')
      }
    })

    it('should create valid SHA-512 hash', () => {
      const result = FileHash.create(validSHA512Hash, 'sha512')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.algorithm).toBe('sha512')
      }
    })

    it('should default to SHA-256', () => {
      const result = FileHash.create(validSHA256Hash)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.algorithm).toBe('sha256')
      }
    })

    it('should normalize hash to lowercase', () => {
      const upperCaseHash = validSHA256Hash.toUpperCase()
      const result = FileHash.create(upperCaseHash)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validSHA256Hash.toLowerCase())
      }
    })

    it('should trim whitespace', () => {
      const hashWithSpaces = `  ${validSHA256Hash}  `
      const result = FileHash.create(hashWithSpaces)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe(validSHA256Hash.toLowerCase())
      }
    })

    it('should reject invalid algorithm', () => {
      const result = FileHash.create(validSHA256Hash, 'md5' as any)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error).toBeInstanceOf(ValidationError)
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('algorithm')
      }
    })

    it('should reject non-hexadecimal characters', () => {
      const invalidHash = 'g'.repeat(64)
      const result = FileHash.create(invalidHash)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.code).toBe('VALIDATION_ERROR')
        expect(result.error.field).toBe('hash')
      }
    })

    it('should reject hash with wrong length for algorithm', () => {
      const shortHash = 'a'.repeat(32) // Too short for SHA-256
      const result = FileHash.create(shortHash, 'sha256')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('64 characters')
      }
    })

    it('should reject empty string', () => {
      const result = FileHash.create('')

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject null', () => {
      const result = FileHash.create(null as any)

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromPrefixed', () => {
    it('should create hash from prefixed string', () => {
      const prefixed = `sha256:${validSHA256Hash}`
      const result = FileHash.fromPrefixed(prefixed)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.algorithm).toBe('sha256')
        expect(result.value.value).toBe(validSHA256Hash.toLowerCase())
      }
    })

    it('should reject prefixed string without colon', () => {
      const result = FileHash.fromPrefixed(validSHA256Hash)

      expect(Result.isErr(result)).toBe(true)
    })

    it('should reject prefixed string with invalid format', () => {
      const result = FileHash.fromPrefixed('invalid')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('fromBuffer', () => {
    it('should compute hash from buffer', async () => {
      const buffer = new TextEncoder().encode('test content')
      const hash = await FileHash.fromBuffer(buffer, 'sha256')

      expect(hash).toBeInstanceOf(FileHash)
      expect(hash.algorithm).toBe('sha256')
      expect(hash.value).toHaveLength(64)
    })

    it('should compute different hashes for different content', async () => {
      const buffer1 = new TextEncoder().encode('content1')
      const buffer2 = new TextEncoder().encode('content2')

      const hash1 = await FileHash.fromBuffer(buffer1)
      const hash2 = await FileHash.fromBuffer(buffer2)

      expect(hash1.equals(hash2)).toBe(false)
    })

    it('should compute same hash for same content', async () => {
      const buffer = new TextEncoder().encode('same content')

      const hash1 = await FileHash.fromBuffer(buffer)
      const hash2 = await FileHash.fromBuffer(buffer)

      expect(hash1.equals(hash2)).toBe(true)
    })
  })

  describe('verify', () => {
    it('should verify matching buffer', async () => {
      const buffer = new TextEncoder().encode('test content')
      const hash = await FileHash.fromBuffer(buffer)

      const isValid = await hash.verify(buffer)

      expect(isValid).toBe(true)
    })

    it('should reject non-matching buffer', async () => {
      const buffer1 = new TextEncoder().encode('content1')
      const buffer2 = new TextEncoder().encode('content2')
      const hash = await FileHash.fromBuffer(buffer1)

      const isValid = await hash.verify(buffer2)

      expect(isValid).toBe(false)
    })
  })

  describe('prefixed and shortened', () => {
    it('should return prefixed hash', () => {
      const hash = FileHash.create(validSHA256Hash).value

      expect(hash.prefixed).toBe(`sha256:${validSHA256Hash.toLowerCase()}`)
    })

    it('should return shortened hash', () => {
      const hash = FileHash.create(validSHA256Hash).value

      const shortened = hash.shortened
      expect(shortened).toHaveLength(15) // 8 + ... + 4
      expect(shortened).toContain('...')
    })
  })

  describe('equality', () => {
    it('should be equal to another hash with same value and algorithm', () => {
      const hash1 = FileHash.create(validSHA256Hash, 'sha256').value
      const hash2 = FileHash.create(validSHA256Hash, 'sha256').value

      expect(hash1.equals(hash2)).toBe(true)
    })

    it('should not be equal to hash with different value', () => {
      const hash1 = FileHash.create(validSHA256Hash, 'sha256').value
      const hash2 = FileHash.create('b'.repeat(64), 'sha256').value

      expect(hash1.equals(hash2)).toBe(false)
    })

    it('should not be equal to hash with different algorithm', () => {
      const hash1 = FileHash.create(validSHA256Hash, 'sha256').value
      const hash2 = FileHash.create(validSHA384Hash, 'sha384').value

      expect(hash1.equals(hash2)).toBe(false)
    })
  })

  describe('toString and toJSON', () => {
    it('should return prefixed format in toString', () => {
      const hash = FileHash.create(validSHA256Hash).value

      expect(hash.toString()).toBe(`sha256:${validSHA256Hash.toLowerCase()}`)
    })

    it('should return object in toJSON', () => {
      const hash = FileHash.create(validSHA256Hash).value
      const json = hash.toJSON()

      expect(json).toHaveProperty('algorithm')
      expect(json).toHaveProperty('hash')
      expect(json.algorithm).toBe('sha256')
      expect(json.hash).toBe(validSHA256Hash.toLowerCase())
    })
  })
})

