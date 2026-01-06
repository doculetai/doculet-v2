/**
 * TrustedDevice Entity Tests
 *
 * Comprehensive tests for the TrustedDevice entity ensuring:
 * - Factory methods work correctly (create, fromPersistence)
 * - Validation logic rejects invalid inputs
 * - Business logic methods work correctly
 * - Entity identity comparison works correctly
 * - Expiration logic works correctly
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TrustedDevice, type TrustedDeviceProps } from '../trusted-device'
import { DeviceFingerprint } from '../../value-objects/device-fingerprint'
import { Result } from '@/domain/shared/types/result'
import { ValidationError } from '@/domain/shared/errors'

describe('TrustedDevice', () => {
  const validUserId = '550e8400-e29b-41d4-a716-446655440000'
  const validDeviceName = 'My MacBook Pro'
  const validUserAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
  const validIpAddress = '192.168.1.1'

  let validFingerprint: DeviceFingerprint

  beforeEach(() => {
    const fingerprintResult = DeviceFingerprint.create({
      userAgent: validUserAgent,
      ipAddress: validIpAddress,
    })
    if (Result.isOk(fingerprintResult)) {
      validFingerprint = fingerprintResult.value
    }
  })

  describe('create factory method', () => {
    it('should create a valid trusted device with required fields', () => {
      const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        expect(device.userId).toBe(validUserId)
        expect(device.fingerprint).toBeDefined()
        expect(device.deviceName).toBe(validDeviceName)
        expect(device.isValid).toBe(true)
        expect(device.isExpired).toBe(false)
        expect(device.createdAt).toBeInstanceOf(Date)
        expect(device.lastUsedAt).toBeInstanceOf(Date)
        expect(device.expiresAt).toBeInstanceOf(Date)
      }
    })

    it('should set default trust duration of 30 days', () => {
      const beforeCreate = Date.now()
      const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        const expectedExpiry = beforeCreate + 30 * 24 * 60 * 60 * 1000
        const actualExpiry = device.expiresAt?.getTime() ?? 0

        // Allow 1 second tolerance
        expect(actualExpiry).toBeGreaterThanOrEqual(expectedExpiry - 1000)
        expect(actualExpiry).toBeLessThanOrEqual(expectedExpiry + 1000)
      }
    })

    it('should accept custom trust duration', () => {
      const trustDays = 7
      const beforeCreate = Date.now()
      const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, trustDays)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        const expectedExpiry = beforeCreate + trustDays * 24 * 60 * 60 * 1000
        const actualExpiry = device.expiresAt?.getTime() ?? 0

        expect(actualExpiry).toBeGreaterThanOrEqual(expectedExpiry - 1000)
        expect(actualExpiry).toBeLessThanOrEqual(expectedExpiry + 1000)
      }
    })

    it('should generate a unique ID for each device', () => {
      const result1 = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      const result2 = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.id.value).not.toBe(result2.value.id.value)
      }
    })

    it('should set createdAt and lastUsedAt to current time', () => {
      const beforeCreate = Date.now()
      const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      const afterCreate = Date.now()

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        expect(device.createdAt.getTime()).toBeGreaterThanOrEqual(beforeCreate)
        expect(device.createdAt.getTime()).toBeLessThanOrEqual(afterCreate)
        expect(device.lastUsedAt.getTime()).toBeGreaterThanOrEqual(beforeCreate)
        expect(device.lastUsedAt.getTime()).toBeLessThanOrEqual(afterCreate)
      }
    })

    describe('validation errors', () => {
      it('should fail when userId is empty', () => {
        const result = TrustedDevice.create('', validFingerprint, validDeviceName)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('User ID is required')
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when userId is whitespace only', () => {
        const result = TrustedDevice.create('   ', validFingerprint, validDeviceName)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when userId is not a valid UUID', () => {
        const result = TrustedDevice.create('not-a-uuid', validFingerprint, validDeviceName)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('User ID must be a valid UUID')
          expect(result.error.field).toBe('userId')
        }
      })

      it('should fail when fingerprint is null/undefined', () => {
        const result = TrustedDevice.create(
          validUserId,
          null as unknown as DeviceFingerprint,
          validDeviceName
        )

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Device fingerprint is required')
          expect(result.error.field).toBe('fingerprint')
        }
      })

      it('should fail when deviceName is empty', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, '')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Device name is required')
          expect(result.error.field).toBe('deviceName')
        }
      })

      it('should fail when deviceName is whitespace only', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, '   ')

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('deviceName')
        }
      })

      it('should fail when deviceName exceeds 100 characters', () => {
        const longName = 'a'.repeat(101)
        const result = TrustedDevice.create(validUserId, validFingerprint, longName)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Device name must be 100 characters or less')
          expect(result.error.field).toBe('deviceName')
        }
      })

      it('should accept deviceName at exactly 100 characters', () => {
        const maxName = 'a'.repeat(100)
        const result = TrustedDevice.create(validUserId, validFingerprint, maxName)

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.deviceName).toBe(maxName)
        }
      })

      it('should fail when trustDurationDays is 0', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, 0)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Trust duration must be between 1 and 365 days')
          expect(result.error.field).toBe('trustDurationDays')
        }
      })

      it('should fail when trustDurationDays is negative', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, -1)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('trustDurationDays')
        }
      })

      it('should fail when trustDurationDays exceeds 365', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, 366)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('trustDurationDays')
        }
      })

      it('should accept trustDurationDays at exactly 365', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, 365)

        expect(Result.isOk(result)).toBe(true)
      })

      it('should accept trustDurationDays at exactly 1', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, 1)

        expect(Result.isOk(result)).toBe(true)
      })
    })
  })

  describe('fromPersistence factory method', () => {
    const validId = '660e8400-e29b-41d4-a716-446655440000'

    const createValidProps = (): TrustedDeviceProps => {
      const now = new Date()
      return {
        userId: validUserId,
        fingerprint: validFingerprint,
        deviceName: validDeviceName,
        lastUsedAt: now,
        createdAt: now,
        expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      }
    }

    it('should reconstitute a trusted device from persistence', () => {
      const props = createValidProps()
      const result = TrustedDevice.fromPersistence(validId, props)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        expect(device.id.value).toBe(validId)
        expect(device.userId).toBe(props.userId)
        expect(device.fingerprint).toBeDefined()
        expect(device.deviceName).toBe(props.deviceName)
        expect(device.createdAt).toEqual(props.createdAt)
        expect(device.lastUsedAt).toEqual(props.lastUsedAt)
        expect(device.expiresAt).toEqual(props.expiresAt)
      }
    })

    it('should reconstitute device without expiresAt', () => {
      const props: TrustedDeviceProps = {
        ...createValidProps(),
        expiresAt: undefined,
      }
      const result = TrustedDevice.fromPersistence(validId, props)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.expiresAt).toBeUndefined()
        expect(result.value.isExpired).toBe(false) // No expiry = not expired
      }
    })

    it('should preserve original timestamps', () => {
      const createdAt = new Date('2024-01-01T00:00:00Z')
      const lastUsedAt = new Date('2024-01-15T12:00:00Z')
      const expiresAt = new Date('2024-02-01T00:00:00Z')

      const props: TrustedDeviceProps = {
        ...createValidProps(),
        createdAt,
        lastUsedAt,
        expiresAt,
      }
      const result = TrustedDevice.fromPersistence(validId, props)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        expect(device.createdAt).toEqual(createdAt)
        expect(device.lastUsedAt).toEqual(lastUsedAt)
        expect(device.expiresAt).toEqual(expiresAt)
      }
    })

    describe('validation errors', () => {
      it('should fail when id is empty', () => {
        const result = TrustedDevice.fromPersistence('', createValidProps())

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('ID is required for reconstitution')
          expect(result.error.field).toBe('id')
        }
      })

      it('should fail when id is null', () => {
        const result = TrustedDevice.fromPersistence(
          null as unknown as string,
          createValidProps()
        )

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail when userId is missing in props', () => {
        const props = createValidProps()
        const invalidProps = { ...props, userId: '' } as TrustedDeviceProps

        const result = TrustedDevice.fromPersistence(validId, invalidProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Required fields missing for reconstitution')
        }
      })

      it('should fail when fingerprint is missing in props', () => {
        const props = createValidProps()
        const invalidProps = { ...props, fingerprint: null } as unknown as TrustedDeviceProps

        const result = TrustedDevice.fromPersistence(validId, invalidProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })

      it('should fail when deviceName is missing in props', () => {
        const props = createValidProps()
        const invalidProps = { ...props, deviceName: '' } as TrustedDeviceProps

        const result = TrustedDevice.fromPersistence(validId, invalidProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })
    })
  })

  describe('recordUsage method', () => {
    it('should update lastUsedAt to current time', () => {
      const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const device = createResult.value
      const originalLastUsedAt = device.lastUsedAt.getTime()

      // Use fake timers to advance time
      vi.useFakeTimers()
      vi.advanceTimersByTime(1000)

      device.recordUsage()

      expect(device.lastUsedAt.getTime()).toBeGreaterThan(originalLastUsedAt)

      vi.useRealTimers()
    })
  })

  describe('matchesFingerprint method', () => {
    it('should return true for exact fingerprint match', () => {
      const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const device = createResult.value

      expect(device.matchesFingerprint(validFingerprint)).toBe(true)
    })

    it('should return true for similar fingerprint (same platform/timezone/language)', () => {
      const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const device = createResult.value

      // Create a similar fingerprint with same platform, timezone, language
      const similarFingerprintResult = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: '10.0.0.1', // Different IP
        platform: validFingerprint.platform,
        timezone: validFingerprint.timezone,
        language: validFingerprint.language,
      })

      if (Result.isOk(similarFingerprintResult)) {
        // isSimilarTo checks platform, timezone, language
        expect(device.matchesFingerprint(similarFingerprintResult.value)).toBe(true)
      }
    })

    it('should return false for completely different fingerprint', () => {
      const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const device = createResult.value

      const differentFingerprintResult = DeviceFingerprint.create({
        userAgent: 'Different/1.0',
        ipAddress: '10.0.0.1',
        platform: 'Windows',
        timezone: 'Pacific/Auckland',
        language: 'fr-FR',
      })

      if (Result.isOk(differentFingerprintResult)) {
        expect(device.matchesFingerprint(differentFingerprintResult.value)).toBe(false)
      }
    })
  })

  describe('expiration logic', () => {
    describe('isExpired', () => {
      it('should return false for non-expired device', () => {
        const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        expect(createResult.value.isExpired).toBe(false)
      })

      it('should return true for expired device', () => {
        const now = new Date()
        const props: TrustedDeviceProps = {
          userId: validUserId,
          fingerprint: validFingerprint,
          deviceName: validDeviceName,
          createdAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000), // 60 days ago
          lastUsedAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
          expiresAt: new Date(now.getTime() - 1000), // Expired 1 second ago
        }

        const result = TrustedDevice.fromPersistence('some-id', props)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.isExpired).toBe(true)
      })

      it('should return false when expiresAt is undefined', () => {
        const now = new Date()
        const props: TrustedDeviceProps = {
          userId: validUserId,
          fingerprint: validFingerprint,
          deviceName: validDeviceName,
          createdAt: now,
          lastUsedAt: now,
          expiresAt: undefined,
        }

        const result = TrustedDevice.fromPersistence('some-id', props)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.isExpired).toBe(false)
      })
    })

    describe('isValid', () => {
      it('should return true for non-expired device', () => {
        const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        expect(createResult.value.isValid).toBe(true)
      })

      it('should return false for expired device', () => {
        const now = new Date()
        const props: TrustedDeviceProps = {
          userId: validUserId,
          fingerprint: validFingerprint,
          deviceName: validDeviceName,
          createdAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
          lastUsedAt: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
          expiresAt: new Date(now.getTime() - 1000),
        }

        const result = TrustedDevice.fromPersistence('some-id', props)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.isValid).toBe(false)
      })

      it('isValid should be the inverse of isExpired', () => {
        const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        expect(Result.isOk(createResult)).toBe(true)
        if (!Result.isOk(createResult)) return

        const device = createResult.value
        expect(device.isValid).toBe(!device.isExpired)
      })
    })
  })

  describe('toPlainObject method', () => {
    it('should serialize all fields correctly', () => {
      const createResult = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const device = createResult.value
      const plain = device.toPlainObject()

      expect(plain.id).toBe(device.id.value)
      expect(plain.userId).toBe(validUserId)
      expect(plain.fingerprint).toBeDefined()
      expect(plain.fingerprint.hash).toBe(validFingerprint.hash)
      expect(plain.deviceName).toBe(validDeviceName)
      expect(plain.createdAt).toEqual(device.createdAt)
      expect(plain.lastUsedAt).toEqual(device.lastUsedAt)
      expect(plain.expiresAt).toEqual(device.expiresAt)
    })

    it('should serialize fingerprint with all its properties', () => {
      const fingerprintResult = DeviceFingerprint.create({
        userAgent: validUserAgent,
        ipAddress: validIpAddress,
        screenResolution: '1920x1080',
        timezone: 'America/New_York',
        language: 'en-US',
        platform: 'MacIntel',
      })

      expect(Result.isOk(fingerprintResult)).toBe(true)
      if (!Result.isOk(fingerprintResult)) return

      const createResult = TrustedDevice.create(
        validUserId,
        fingerprintResult.value,
        validDeviceName
      )
      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const plain = createResult.value.toPlainObject()

      expect(plain.fingerprint.userAgent).toBe(validUserAgent)
      expect(plain.fingerprint.ipAddress).toBe(validIpAddress)
      expect(plain.fingerprint.screenResolution).toBe('1920x1080')
      expect(plain.fingerprint.timezone).toBe('America/New_York')
      expect(plain.fingerprint.language).toBe('en-US')
      expect(plain.fingerprint.platform).toBe('MacIntel')
    })
  })

  describe('DDD patterns', () => {
    describe('Entity identity', () => {
      it('should have a unique identity', () => {
        const result1 = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        const result2 = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          expect(result1.value.equals(result2.value)).toBe(false)
        }
      })

      it('should compare equality by ID only', () => {
        const id = '660e8400-e29b-41d4-a716-446655440000'
        const now = new Date()

        const props1: TrustedDeviceProps = {
          userId: validUserId,
          fingerprint: validFingerprint,
          deviceName: 'Device 1',
          createdAt: now,
          lastUsedAt: now,
          expiresAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
        }

        const differentFingerprintResult = DeviceFingerprint.create({
          userAgent: 'Different/1.0',
          ipAddress: '10.0.0.1',
        })
        expect(Result.isOk(differentFingerprintResult)).toBe(true)
        if (!Result.isOk(differentFingerprintResult)) return

        const props2: TrustedDeviceProps = {
          userId: validUserId,
          fingerprint: differentFingerprintResult.value,
          deviceName: 'Device 2',
          createdAt: now,
          lastUsedAt: now,
        }

        const result1 = TrustedDevice.fromPersistence(id, props1)
        const result2 = TrustedDevice.fromPersistence(id, props2)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Same ID, so should be equal despite different data
          expect(result1.value.equals(result2.value)).toBe(true)
        }
      })

      it('should return false when comparing with null', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.equals(null)).toBe(false)
      })

      it('should return false when comparing with undefined', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)
        expect(Result.isOk(result)).toBe(true)
        if (!Result.isOk(result)) return

        expect(result.value.equals(undefined)).toBe(false)
      })
    })

    describe('Result pattern', () => {
      it('should return Result from create factory method', () => {
        const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName)

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })

      it('should return Result from fromPersistence factory method', () => {
        const now = new Date()
        const result = TrustedDevice.fromPersistence('some-id', {
          userId: validUserId,
          fingerprint: validFingerprint,
          deviceName: validDeviceName,
          createdAt: now,
          lastUsedAt: now,
        })

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })
    })
  })

  describe('trust duration variations', () => {
    const durations = [1, 7, 14, 30, 60, 90, 180, 365]

    it.each(durations)('should accept trust duration of %i days', (days) => {
      const result = TrustedDevice.create(validUserId, validFingerprint, validDeviceName, days)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const device = result.value
        const expectedExpiry = Date.now() + days * 24 * 60 * 60 * 1000
        const actualExpiry = device.expiresAt?.getTime() ?? 0

        // Allow 2 second tolerance
        expect(actualExpiry).toBeGreaterThanOrEqual(expectedExpiry - 2000)
        expect(actualExpiry).toBeLessThanOrEqual(expectedExpiry + 2000)
      }
    })
  })
})
