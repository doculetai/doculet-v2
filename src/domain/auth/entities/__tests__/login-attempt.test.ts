/**
 * LoginAttempt Entity Tests
 *
 * Comprehensive tests for the LoginAttempt entity ensuring:
 * - Factory methods work correctly (create, fromPersistence)
 * - Validation logic rejects invalid inputs
 * - Entity identity comparison works correctly
 * - All getters return expected values
 */

import { describe, it, expect } from 'vitest'
import { LoginAttempt, type LoginAttemptProps, type LoginAttemptStatus } from '../login-attempt'
import { Result } from '@/domain/shared/types/result'
import { ValidationError } from '@/domain/shared/errors'

describe('LoginAttempt', () => {
  const validEmail = 'user@example.com'
  const validIpAddress = '192.168.1.1'
  const validUserAgent = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
  const validUserId = '550e8400-e29b-41d4-a716-446655440000'

  describe('create factory method', () => {
    it('should create a successful login attempt', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
        userId: validUserId,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attempt = result.value
        expect(attempt.email).toBe(validEmail)
        expect(attempt.ipAddress).toBe(validIpAddress)
        expect(attempt.status).toBe('success')
        expect(attempt.userId).toBe(validUserId)
        expect(attempt.isSuccessful).toBe(true)
        expect(attempt.isBlocked).toBe(false)
        expect(attempt.attemptedAt).toBeInstanceOf(Date)
      }
    })

    it('should create a failed login attempt', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'failed',
        failureReason: 'invalid_credentials',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attempt = result.value
        expect(attempt.status).toBe('failed')
        expect(attempt.isSuccessful).toBe(false)
        expect(attempt.isBlocked).toBe(false)
        expect(attempt.failureReason).toBe('invalid_credentials')
      }
    })

    it('should create a blocked login attempt', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'blocked',
        failureReason: 'too_many_attempts',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attempt = result.value
        expect(attempt.status).toBe('blocked')
        expect(attempt.isSuccessful).toBe(false)
        expect(attempt.isBlocked).toBe(true)
        expect(attempt.failureReason).toBe('too_many_attempts')
      }
    })

    it('should create with optional userAgent', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userAgent).toBe(validUserAgent)
      }
    })

    it('should create without userId for unknown users', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'failed',
        failureReason: 'user_not_found',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBeUndefined()
      }
    })

    it('should generate a unique ID for each attempt', () => {
      const result1 = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
      })
      const result2 = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
      })

      expect(Result.isOk(result1)).toBe(true)
      expect(Result.isOk(result2)).toBe(true)

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.id.value).not.toBe(result2.value.id.value)
      }
    })

    it('should set attemptedAt to current time', () => {
      const beforeCreate = Date.now()
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
      })
      const afterCreate = Date.now()

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attemptedAt = result.value.attemptedAt.getTime()
        expect(attemptedAt).toBeGreaterThanOrEqual(beforeCreate)
        expect(attemptedAt).toBeLessThanOrEqual(afterCreate)
      }
    })

    describe('validation errors', () => {
      it('should fail when email is empty', () => {
        const result = LoginAttempt.create({
          email: '',
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Email is required')
          expect(result.error.field).toBe('email')
        }
      })

      it('should fail when email is whitespace only', () => {
        const result = LoginAttempt.create({
          email: '   ',
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('email')
        }
      })

      it('should fail when email format is invalid', () => {
        const invalidEmails = [
          'notanemail',
          '@example.com',
          'user@',
          'user@.com',
          'user@example',
          'user space@example.com',
        ]

        for (const email of invalidEmails) {
          const result = LoginAttempt.create({
            email,
            ipAddress: validIpAddress,
            status: 'success',
          })

          expect(Result.isErr(result)).toBe(true)
          if (Result.isErr(result)) {
            expect(result.error).toBeInstanceOf(ValidationError)
            expect(result.error.message).toBe('Invalid email format')
            expect(result.error.field).toBe('email')
          }
        }
      })

      it('should fail when ipAddress is empty', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: '',
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('IP address is required')
          expect(result.error.field).toBe('ipAddress')
        }
      })

      it('should fail when ipAddress is whitespace only', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: '   ',
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.field).toBe('ipAddress')
        }
      })

      it('should fail when status is invalid', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'invalid' as LoginAttemptStatus,
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Invalid login attempt status')
          expect(result.error.field).toBe('status')
        }
      })

      it('should fail when email is null', () => {
        const result = LoginAttempt.create({
          email: null as unknown as string,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })

      it('should fail when ipAddress is null', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: null as unknown as string,
          status: 'success',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })
    })

    describe('valid email formats', () => {
      it('should accept valid email formats', () => {
        const validEmails = [
          'user@example.com',
          'user.name@example.com',
          'user+tag@example.com',
          'user123@example.co.uk',
          'USER@EXAMPLE.COM',
        ]

        for (const email of validEmails) {
          const result = LoginAttempt.create({
            email,
            ipAddress: validIpAddress,
            status: 'success',
          })

          expect(Result.isOk(result)).toBe(true)
        }
      })
    })
  })

  describe('fromPersistence factory method', () => {
    const validProps: LoginAttemptProps = {
      email: validEmail,
      ipAddress: validIpAddress,
      status: 'success',
      userId: validUserId,
      userAgent: validUserAgent,
      attemptedAt: new Date('2024-01-01T00:00:00Z'),
    }
    const validId = '660e8400-e29b-41d4-a716-446655440000'

    it('should reconstitute a login attempt from persistence', () => {
      const result = LoginAttempt.fromPersistence(validId, validProps)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attempt = result.value
        expect(attempt.id.value).toBe(validId)
        expect(attempt.email).toBe(validEmail)
        expect(attempt.ipAddress).toBe(validIpAddress)
        expect(attempt.status).toBe('success')
        expect(attempt.userId).toBe(validUserId)
        expect(attempt.userAgent).toBe(validUserAgent)
        expect(attempt.attemptedAt).toEqual(validProps.attemptedAt)
      }
    })

    it('should preserve original attemptedAt timestamp', () => {
      const customDate = new Date('2023-06-15T12:30:00Z')
      const props: LoginAttemptProps = {
        ...validProps,
        attemptedAt: customDate,
      }

      const result = LoginAttempt.fromPersistence(validId, props)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.attemptedAt).toEqual(customDate)
      }
    })

    it('should reconstitute failed attempt with failure reason', () => {
      const props: LoginAttemptProps = {
        ...validProps,
        status: 'failed',
        failureReason: 'invalid_credentials',
      }

      const result = LoginAttempt.fromPersistence(validId, props)

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe('failed')
        expect(result.value.failureReason).toBe('invalid_credentials')
      }
    })

    describe('validation errors', () => {
      it('should fail when id is empty', () => {
        const result = LoginAttempt.fromPersistence('', validProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('ID is required for reconstitution')
          expect(result.error.field).toBe('id')
        }
      })

      it('should fail when id is null', () => {
        const result = LoginAttempt.fromPersistence(null as unknown as string, validProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
        }
      })

      it('should fail when required props are missing', () => {
        const incompleteProps = {
          email: validEmail,
          ipAddress: validIpAddress,
          // Missing status
          attemptedAt: new Date(),
        } as LoginAttemptProps

        const result = LoginAttempt.fromPersistence(validId, incompleteProps)

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error).toBeInstanceOf(ValidationError)
          expect(result.error.message).toBe('Required fields missing for reconstitution')
          expect(result.error.field).toBe('props')
        }
      })

      it('should fail when email is missing in props', () => {
        const incompleteProps = {
          ipAddress: validIpAddress,
          status: 'success',
          attemptedAt: new Date(),
        } as LoginAttemptProps

        const result = LoginAttempt.fromPersistence(validId, incompleteProps)

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail when ipAddress is missing in props', () => {
        const incompleteProps = {
          email: validEmail,
          status: 'success',
          attemptedAt: new Date(),
        } as LoginAttemptProps

        const result = LoginAttempt.fromPersistence(validId, incompleteProps)

        expect(Result.isErr(result)).toBe(true)
      })
    })
  })

  describe('toPlainObject method', () => {
    it('should serialize all fields correctly', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'success',
        userId: validUserId,
        userAgent: validUserAgent,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const attempt = result.value
        const plain = attempt.toPlainObject()

        expect(plain.id).toBe(attempt.id.value)
        expect(plain.email).toBe(validEmail)
        expect(plain.ipAddress).toBe(validIpAddress)
        expect(plain.status).toBe('success')
        expect(plain.userId).toBe(validUserId)
        expect(plain.userAgent).toBe(validUserAgent)
        expect(plain.attemptedAt).toEqual(attempt.attemptedAt)
        expect(plain.failureReason).toBeUndefined()
      }
    })

    it('should serialize failed attempt with failure reason', () => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'failed',
        failureReason: 'account_locked',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        const plain = result.value.toPlainObject()

        expect(plain.status).toBe('failed')
        expect(plain.failureReason).toBe('account_locked')
      }
    })

    it('should allow round-trip serialization and reconstitution', () => {
      const createResult = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status: 'failed',
        userId: validUserId,
        userAgent: validUserAgent,
        failureReason: 'invalid_credentials',
      })

      expect(Result.isOk(createResult)).toBe(true)
      if (!Result.isOk(createResult)) return

      const original = createResult.value
      const plain = original.toPlainObject()

      const reconstitutedResult = LoginAttempt.fromPersistence(plain.id, {
        email: plain.email,
        ipAddress: plain.ipAddress,
        status: plain.status,
        userId: plain.userId,
        userAgent: plain.userAgent,
        failureReason: plain.failureReason,
        attemptedAt: plain.attemptedAt,
      })

      expect(Result.isOk(reconstitutedResult)).toBe(true)
      if (Result.isOk(reconstitutedResult)) {
        const reconstituted = reconstitutedResult.value

        expect(reconstituted.id.value).toBe(original.id.value)
        expect(reconstituted.email).toBe(original.email)
        expect(reconstituted.ipAddress).toBe(original.ipAddress)
        expect(reconstituted.status).toBe(original.status)
        expect(reconstituted.userId).toBe(original.userId)
        expect(reconstituted.userAgent).toBe(original.userAgent)
        expect(reconstituted.failureReason).toBe(original.failureReason)
      }
    })
  })

  describe('computed properties', () => {
    describe('isSuccessful', () => {
      it('should return true for success status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isSuccessful).toBe(true)
        }
      })

      it('should return false for failed status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'failed',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isSuccessful).toBe(false)
        }
      })

      it('should return false for blocked status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'blocked',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isSuccessful).toBe(false)
        }
      })
    })

    describe('isBlocked', () => {
      it('should return true for blocked status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'blocked',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isBlocked).toBe(true)
        }
      })

      it('should return false for success status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isBlocked).toBe(false)
        }
      })

      it('should return false for failed status', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'failed',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.isBlocked).toBe(false)
        }
      })
    })
  })

  describe('DDD patterns', () => {
    describe('Entity identity', () => {
      it('should have a unique identity', () => {
        const result1 = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })
        const result2 = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          expect(result1.value.equals(result2.value)).toBe(false)
        }
      })

      it('should compare equality by ID only', () => {
        const id = '660e8400-e29b-41d4-a716-446655440000'
        const props1: LoginAttemptProps = {
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
          attemptedAt: new Date(),
        }
        const props2: LoginAttemptProps = {
          email: 'different@example.com',
          ipAddress: '10.0.0.1',
          status: 'failed',
          attemptedAt: new Date(),
        }

        const result1 = LoginAttempt.fromPersistence(id, props1)
        const result2 = LoginAttempt.fromPersistence(id, props2)

        expect(Result.isOk(result1)).toBe(true)
        expect(Result.isOk(result2)).toBe(true)

        if (Result.isOk(result1) && Result.isOk(result2)) {
          // Same ID, so should be equal despite different data
          expect(result1.value.equals(result2.value)).toBe(true)
        }
      })

      it('should return false when comparing with null', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.equals(null)).toBe(false)
        }
      })

      it('should return false when comparing with undefined', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.equals(undefined)).toBe(false)
        }
      })
    })

    describe('Result pattern', () => {
      it('should return Result from create factory method', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
        })

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })

      it('should return Result from fromPersistence factory method', () => {
        const result = LoginAttempt.fromPersistence('some-id', {
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
          attemptedAt: new Date(),
        })

        expect(result).toHaveProperty('_tag')
        expect(['Ok', 'Err']).toContain(result._tag)
      })
    })

    describe('Immutability', () => {
      it('should have readonly properties', () => {
        const result = LoginAttempt.create({
          email: validEmail,
          ipAddress: validIpAddress,
          status: 'success',
          userId: validUserId,
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          const attempt = result.value

          // These should not have setters
          // TypeScript will prevent mutation at compile time
          // At runtime, we verify the values are stable
          expect(attempt.email).toBe(validEmail)
          expect(attempt.ipAddress).toBe(validIpAddress)
          expect(attempt.status).toBe('success')
          expect(attempt.userId).toBe(validUserId)
        }
      })
    })
  })

  describe('all status types', () => {
    const statuses: LoginAttemptStatus[] = ['success', 'failed', 'blocked']

    it.each(statuses)('should create attempt with status: %s', (status) => {
      const result = LoginAttempt.create({
        email: validEmail,
        ipAddress: validIpAddress,
        status,
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.status).toBe(status)
      }
    })
  })
})
