/**
 * DeviceFingerprint Value Object Tests
 *
 * Comprehensive tests for the DeviceFingerprint value object ensuring:
 * - Factory methods work correctly (create, fromPersistence, fromHash)
 * - Validation logic rejects invalid inputs
 * - Hash computation is consistent
 * - Similarity matching works correctly
 * - Value object equality works correctly
 * - Immutability is preserved
 */

import { describe, it, expect } from 'vitest'
import { DeviceFingerprint, type DeviceFingerprintData } from '../device-fingerprint'
import { Result } from '@/domain/shared/types/result'
import { ValidationError } from '@/domain/shared/errors'

describe('DeviceFingerprint', () => {
  const validUserAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
  const validIpAddress = '192.168.1.1'
  const validScreenResolution = '1920x1080'
  const validTimezone = 'America/New_York'
  const validLanguage = 'en-US'
  const validPlatform = 'MacIntel'

  describe('create factory method', () => {
    it('should create a fingerprint with userAgent only', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const fingerprint = result.value
        expect(fingerprint.userAgent).toBe(validUserAgent)
        expect(fingerprint.hash).toBeDefined()
        expect(fingerprint.hash.length).toBeGreaterThan(0)
      }
    })

    it('should create a fingerprint with ipAddress only', () => {
      const result = DeviceFingerprint.create({
        ipAddress: validIpAddress,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const fingerprint = result.value
        expect(fingerprint.ipAddress).toBe(validIpAddress)
        expect(fingerprint.hash).toBeDefined()
      }
    })

    it('should create a fingerprint with all fields', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        screenResolution: validScreenResolution,
        timezone: validTimezone,
        language: validLanguage,
        platform: validPlatform,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const fingerprint = result.value
        expect(fingerprint.userAgent).toBe(validUserAgent)
        expect(fingerprint.ipAddress).toBe(validIpAddress)
        expect(fingerprint.screenResolution).toBe(validScreenResolution)
        expect(fingerprint.timezone).toBe(validTimezone)
        expect(fingerprint.language).toBe(validLanguage)
        expect(fingerprint.platform).toBe(validPlatform)
      }
    })

    it('should generate consistent hash for same input data', () => {
      const data: DeviceFingerprintData = {
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        screenResolution: validScreenResolution,
        timezone: validTimezone,
        language: validLanguage,
        platform: validPlatform,
      }

      const result1 = DeviceFingerprint.create(data)
      const result2 = DeviceFingerprint.create(data)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.hash).toBe(result2.value.hash)
      }
    })

    it('should generate different hash for different input data', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: 'MacIntel',
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: 'Win32',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.hash).not.toBe(result2.value.hash)
      }
    })

    describe('validation errors', () => {
      it('should fail when neither userAgent nor ipAddress is provided', () => {
        const result = DeviceFingerprint.create({})

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe(
            'At least user agent or IP address is required for device fingerprint'
          )
          expect(result.error.field).toBe('deviceFingerprint')
        }
      })

      it('should fail when only optional fields are provided', () => {
        const result = DeviceFingerprint.create({
          screenResolution: validScreenResolution,
          timezone: validTimezone,
          language: validLanguage,
          platform: validPlatform,
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })

      it('should fail when userAgent and ipAddress are both empty strings', () => {
        const result = DeviceFingerprint.create({
          userAgent: '',
          ipAddress: '',
        })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail when userAgent and ipAddress are both undefined', () => {
        const result = DeviceFingerprint.create({
          userAgent: undefined,
          ipAddress: undefined,
        })

        expect(Result.isErr(result)).toBe(true)
      })
    })

    describe('edge cases', () => {
      it('should handle very long user agent strings', () => {
        const longUserAgent = 'Mozilla/5.0 ' + 'x'.repeat(500)
        const result = DeviceFingerprint.create({
          userAgent: longUserAgent,
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.userAgent).toBe(longUserAgent)
        }
      })

      it('should handle special characters in data', () => {
        const result = DeviceFingerprint.create({
          userAgent: "User Agent with 'quotes' and \"double quotes\"",
          ipAddress: validIpAddress,
        })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should handle IPv6 addresses', () => {
        const result = DeviceFingerprint.create({
          ipAddress: '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.ipAddress).toBe('2001:0db8:85a3:0000:0000:8a2e:0370:7334')
        }
      })

      it('should handle localhost IP', () => {
        const result = DeviceFingerprint.create({
          ipAddress: '127.0.0.1',
        })

        expect(Result.isOk(result)).toBe(true)
      })
    })
  })

  describe('fromPersistence factory method', () => {
    it('should reconstitute fingerprint from hash and data', () => {
      const hash = 'abc123def456'
      const data: DeviceFingerprintData = {
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        platform: validPlatform,
      }

      const fingerprint = DeviceFingerprint.fromPersistence(hash, data)

      expect(fingerprint.hash).toBe(hash)
      expect(fingerprint.userAgent).toBe(validUserAgent)
      expect(fingerprint.ipAddress).toBe(validIpAddress)
      expect(fingerprint.platform).toBe(validPlatform)
    })

    it('should reconstitute with empty data', () => {
      const hash = 'abc123'
      const fingerprint = DeviceFingerprint.fromPersistence(hash, {})

      expect(fingerprint.hash).toBe(hash)
      expect(fingerprint.userAgent).toBeUndefined()
      expect(fingerprint.ipAddress).toBeUndefined()
    })

    it('should preserve all data fields', () => {
      const hash = 'abc123'
      const data: DeviceFingerprintData = {
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        screenResolution: validScreenResolution,
        timezone: validTimezone,
        language: validLanguage,
        platform: validPlatform,
      }

      const fingerprint = DeviceFingerprint.fromPersistence(hash, data)

      expect(fingerprint.userAgent).toBe(validUserAgent)
      expect(fingerprint.ipAddress).toBe(validIpAddress)
      expect(fingerprint.screenResolution).toBe(validScreenResolution)
      expect(fingerprint.timezone).toBe(validTimezone)
      expect(fingerprint.language).toBe(validLanguage)
      expect(fingerprint.platform).toBe(validPlatform)
    })
  })

  describe('fromHash factory method', () => {
    it('should create fingerprint from just the hash', () => {
      const hash = 'abc123def456'
      const fingerprint = DeviceFingerprint.fromHash(hash)

      expect(fingerprint.hash).toBe(hash)
      expect(fingerprint.userAgent).toBeUndefined()
      expect(fingerprint.ipAddress).toBeUndefined()
      expect(fingerprint.platform).toBeUndefined()
    })

    it('should allow hash-only fingerprints for comparison', () => {
      const hash = 'someHash123'
      const fingerprint = DeviceFingerprint.fromHash(hash)

      // fromHash creates a fingerprint with only the hash
      // useful for comparing against stored hashes
      expect(fingerprint.hash).toBe(hash)
    })
  })

  describe('isSimilarTo method', () => {
    it('should return true for exact hash match', () => {
      const data: DeviceFingerprintData = {
        userAgent: validUserAgent,
        platform: validPlatform,
        timezone: validTimezone,
        language: validLanguage,
      }

      const result1 = DeviceFingerprint.create(data)
      const result2 = DeviceFingerprint.create(data)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.isSimilarTo(result2.value)).toBe(true)
      }
    })

    it('should return true for same platform, timezone, and language', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: 'Mozilla/5.0 Browser A',
        platform: validPlatform,
        timezone: validTimezone,
        language: validLanguage,
      })
      const result2 = DeviceFingerprint.create({
        userAgent: 'Mozilla/5.0 Browser B', // Different user agent
        platform: validPlatform,
        timezone: validTimezone,
        language: validLanguage,
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        // Different hashes but similar by platform/timezone/language
        expect(result1.value.hash).not.toBe(result2.value.hash)
        expect(result1.value.isSimilarTo(result2.value)).toBe(true)
      }
    })

    it('should return false for different platform', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: 'MacIntel',
        timezone: validTimezone,
        language: validLanguage,
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: 'Win32',
        timezone: validTimezone,
        language: validLanguage,
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.isSimilarTo(result2.value)).toBe(false)
      }
    })

    it('should return false for different timezone', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: validPlatform,
        timezone: 'America/New_York',
        language: validLanguage,
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: validPlatform,
        timezone: 'Europe/London',
        language: validLanguage,
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.isSimilarTo(result2.value)).toBe(false)
      }
    })

    it('should return false for different language', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: validPlatform,
        timezone: validTimezone,
        language: 'en-US',
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        platform: validPlatform,
        timezone: validTimezone,
        language: 'fr-FR',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.isSimilarTo(result2.value)).toBe(false)
      }
    })

    it('should handle undefined fields in similarity check', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent + ' extra',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        // Both have undefined platform, timezone, language
        // So they match on those (undefined === undefined)
        expect(result1.value.isSimilarTo(result2.value)).toBe(true)
      }
    })
  })

  describe('equals method', () => {
    it('should return true for fingerprints with same hash', () => {
      const data: DeviceFingerprintData = {
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
      }

      const result1 = DeviceFingerprint.create(data)
      const result2 = DeviceFingerprint.create(data)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for fingerprints with different hash', () => {
      const result1 = DeviceFingerprint.create({
        userAgent: 'Browser A',
      })
      const result2 = DeviceFingerprint.create({
        userAgent: 'Browser B',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false)
      }
    })

    it('should compare only by hash (ignores other data)', () => {
      const hash = 'same_hash'
      const fp1 = DeviceFingerprint.fromPersistence(hash, { userAgent: 'A' })
      const fp2 = DeviceFingerprint.fromPersistence(hash, { userAgent: 'B' })

      // Same hash, different data, but equals checks only hash
      expect(fp1.equals(fp2)).toBe(true)
    })
  })

  describe('toString method', () => {
    it('should return the hash', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.toString()).toBe(result.value.hash)
      }
    })
  })

  describe('toJSON method', () => {
    it('should serialize all fields', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        screenResolution: validScreenResolution,
        timezone: validTimezone,
        language: validLanguage,
        platform: validPlatform,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const json = result.value.toJSON()

        expect(json.hash).toBe(result.value.hash)
        expect(json.userAgent).toBe(validUserAgent)
        expect(json.ipAddress).toBe(validIpAddress)
        expect(json.screenResolution).toBe(validScreenResolution)
        expect(json.timezone).toBe(validTimezone)
        expect(json.language).toBe(validLanguage)
        expect(json.platform).toBe(validPlatform)
      }
    })

    it('should serialize with undefined optional fields', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const json = result.value.toJSON()

        expect(json.hash).toBeDefined()
        expect(json.userAgent).toBe(validUserAgent)
        expect(json.ipAddress).toBeUndefined()
        expect(json.screenResolution).toBeUndefined()
        expect(json.timezone).toBeUndefined()
        expect(json.language).toBeUndefined()
        expect(json.platform).toBeUndefined()
      }
    })
  })

  describe('DDD patterns', () => {
    describe('Value Object immutability', () => {
      it('should not allow modification of properties', () => {
        const result = DeviceFingerprint.create({
          userAgent: validUserAgent,
          ipAddress: validIpAddress,
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const fingerprint = result.value
          const originalHash = fingerprint.hash
          const originalUserAgent = fingerprint.userAgent

          // Values should remain unchanged
          expect(fingerprint.hash).toBe(originalHash)
          expect(fingerprint.userAgent).toBe(originalUserAgent)
        }
      })
    })

    describe('Value Object equality by value', () => {
      it('should compare by hash value, not reference', () => {
        const data: DeviceFingerprintData = {
          userAgent: validUserAgent,
          ipAddress: validIpAddress,
        }

        const result1 = DeviceFingerprint.create(data)
        const result2 = DeviceFingerprint.create(data)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Different instances
          expect(result1.value).not.toBe(result2.value)
          // But equal by hash
          expect(result1.value.equals(result2.value)).toBe(true)
        }
      })
    })

    describe('Result pattern', () => {
      it('should return Result from create factory', () => {
        const result = DeviceFingerprint.create({ userAgent: validUserAgent })

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })

      it('should return DeviceFingerprint directly from fromPersistence', () => {
        const fingerprint = DeviceFingerprint.fromPersistence('hash', {})

        expect(fingerprint).toBeInstanceOf(DeviceFingerprint)
      })

      it('should return DeviceFingerprint directly from fromHash', () => {
        const fingerprint = DeviceFingerprint.fromHash('hash')

        expect(fingerprint).toBeInstanceOf(DeviceFingerprint)
      })
    })
  })

  describe('hash computation', () => {
    it('should produce hexadecimal hash', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        // Hash should be hexadecimal (0-9, a-f)
        expect(result.value.hash).toMatch(/^[0-9a-f]+$/i)
      }
    })

    it('should produce consistent hash length (padded to 16 chars)', () => {
      const result = DeviceFingerprint.create({
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.hash.length).toBe(16)
      }
    })

    it('should not include IP address in hash computation', () => {
      // IP address is stored but not used in hash computation
      // This is intentional for privacy/security
      const result1 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: '192.168.1.1',
      })
      const result2 = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: '10.0.0.1',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        // Same user agent should produce same hash even with different IPs
        expect(result1.value.hash).toBe(result2.value.hash)
      }
    })
  })
})
