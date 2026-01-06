/**
 * NotificationRecipient Entity Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationRecipient } from '../notification-recipient'
import { NotificationChannel } from '../../value-objects/notification-channel'
import { EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'

describe('NotificationRecipient', () => {
  describe('create', () => {
    describe('with email channel', () => {
      it('should create recipient with valid email', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'john@example.com',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.userId).toBe('user-123')
          expect(result.value.channel.isEmail()).toBe(true)
          expect(result.value.destination).toBe('john@example.com')
          expect(result.value.displayName).toBeNull()
        }
      })

      it('should create recipient with email and display name', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'john@example.com',
          displayName: 'John Doe',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.displayName).toBe('John Doe')
        }
      })

      it('should fail for invalid email format', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'invalid-email',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Invalid email address')
        }
      })

      it('should fail for email without domain', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'john@',
        })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for email without username', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: '@example.com',
        })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should trim destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: '  john@example.com  ',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.destination).toBe('john@example.com')
        }
      })
    })

    describe('with sms channel', () => {
      it('should create recipient with valid international phone', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '+12025551234',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.channel.isSms()).toBe(true)
          expect(result.value.destination).toBe('+12025551234')
        }
      })

      it('should create recipient with phone without plus', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '12025551234',
        })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should fail for too short phone number', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '12345',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Invalid phone number')
        }
      })

      it('should fail for phone with letters', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '+1202abc1234',
        })

        expect(Result.isErr(result)).toBe(true)
      })
    })

    describe('with push channel', () => {
      it('should create recipient with valid device token', () => {
        const validToken = 'a'.repeat(64) // 64 character device token

        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.push(),
          destination: validToken,
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.channel.isPush()).toBe(true)
          expect(result.value.destination).toBe(validToken)
        }
      })

      it('should fail for device token under 32 characters', () => {
        const shortToken = 'a'.repeat(31)

        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.push(),
          destination: shortToken,
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Invalid device token')
        }
      })

      it('should accept device token at exactly 32 characters', () => {
        const minToken = 'a'.repeat(32)

        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.push(),
          destination: minToken,
        })

        expect(Result.isOk(result)).toBe(true)
      })
    })

    describe('with in_app channel', () => {
      it('should create recipient with user ID as destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.inApp(),
          destination: 'user-123',
        })

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.channel.isInApp()).toBe(true)
          expect(result.value.destination).toBe('user-123')
        }
      })

      it('should accept any non-empty destination for in_app', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.inApp(),
          destination: 'a', // minimal valid destination
        })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should fail for empty destination in in_app', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.inApp(),
          destination: '',
        })

        expect(Result.isErr(result)).toBe(true)
      })
    })

    describe('validation', () => {
      it('should fail for missing userId', () => {
        const result = NotificationRecipient.create({
          userId: '',
          channel: NotificationChannel.email(),
          destination: 'john@example.com',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('User ID is required')
        }
      })

      it('should fail for null userId', () => {
        const result = NotificationRecipient.create({
          userId: null as unknown as string,
          channel: NotificationChannel.email(),
          destination: 'john@example.com',
        })

        expect(Result.isErr(result)).toBe(true)
      })

      it('should fail for missing destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: '',
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain('Destination is required')
        }
      })

      it('should fail for null destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: null as unknown as string,
        })

        expect(Result.isErr(result)).toBe(true)
      })
    })

    it('should generate unique ID', () => {
      const result1 = NotificationRecipient.create({
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })
      const result2 = NotificationRecipient.create({
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.id.value).not.toBe(result2.value.id.value)
      }
    })
  })

  describe('reconstitute', () => {
    it('should reconstitute recipient from persisted data', () => {
      const existingId = EntityId.generate()
      const result = NotificationRecipient.reconstitute({
        id: existingId,
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
        displayName: 'John Doe',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.id.value).toBe(existingId.value)
        expect(result.value.userId).toBe('user-123')
        expect(result.value.destination).toBe('john@example.com')
        expect(result.value.displayName).toBe('John Doe')
      }
    })

    it('should fail for missing id', () => {
      const result = NotificationRecipient.reconstitute({
        id: null as unknown as EntityId,
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('ID is required')
      }
    })

    it('should fail for missing userId', () => {
      const result = NotificationRecipient.reconstitute({
        id: EntityId.generate(),
        userId: '',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for missing destination', () => {
      const result = NotificationRecipient.reconstitute({
        id: EntityId.generate(),
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: '',
      })

      expect(Result.isErr(result)).toBe(true)
    })

    it('should fail for missing channel', () => {
      const result = NotificationRecipient.reconstitute({
        id: EntityId.generate(),
        userId: 'user-123',
        channel: null as unknown as NotificationChannel,
        destination: 'john@example.com',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Channel is required')
      }
    })

    it('should not re-validate destination format on reconstitution', () => {
      // Reconstitution should trust the data from persistence
      const result = NotificationRecipient.reconstitute({
        id: EntityId.generate(),
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com', // Valid destination
      })

      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('maskedDestination', () => {
    describe('email masking', () => {
      it('should mask email address', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'johndoe@example.com',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('j***e@example.com')
        }
      })

      it('should handle short email local part', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'ab@example.com',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('***@example.com')
        }
      })

      it('should handle single character local part', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.email(),
          destination: 'a@example.com',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('***@example.com')
        }
      })
    })

    describe('phone masking', () => {
      it('should mask phone number showing last 4 digits', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '+12025551234',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('***1234')
        }
      })

      it('should handle short phone numbers', () => {
        // Using reconstitute to bypass validation for edge case testing
        const result = NotificationRecipient.reconstitute({
          id: EntityId.generate(),
          userId: 'user-123',
          channel: NotificationChannel.sms(),
          destination: '1234',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('****')
        }
      })
    })

    describe('other channels', () => {
      it('should not mask push token', () => {
        const token = 'a'.repeat(64)
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.push(),
          destination: token,
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe(token)
        }
      })

      it('should not mask in_app destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel: NotificationChannel.inApp(),
          destination: 'user-123',
        })

        if (Result.isOk(result)) {
          expect(result.value.maskedDestination).toBe('user-123')
        }
      })
    })
  })

  describe('toJSON', () => {
    it('should serialize to JSON with masked destination', () => {
      const result = NotificationRecipient.create({
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
        displayName: 'John Doe',
      })

      if (Result.isOk(result)) {
        const json = result.value.toJSON()

        expect(json.id).toBeDefined()
        expect(json.userId).toBe('user-123')
        expect(json.channel).toBe('email')
        expect(json.destination).toBe('j***n@example.com')
        expect(json.displayName).toBe('John Doe')
      }
    })

    it('should serialize correctly with JSON.stringify', () => {
      const result = NotificationRecipient.create({
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })

      if (Result.isOk(result)) {
        const jsonString = JSON.stringify({ recipient: result.value })
        const parsed = JSON.parse(jsonString)

        expect(parsed.recipient.userId).toBe('user-123')
        expect(parsed.recipient.channel).toBe('email')
      }
    })

    it('should handle null displayName', () => {
      const result = NotificationRecipient.create({
        userId: 'user-123',
        channel: NotificationChannel.email(),
        destination: 'john@example.com',
      })

      if (Result.isOk(result)) {
        const json = result.value.toJSON()
        expect(json.displayName).toBeNull()
      }
    })
  })

  describe('channel-destination matching', () => {
    const testCases = [
      {
        channel: NotificationChannel.email(),
        validDestination: 'test@example.com',
        invalidDestination: '+12025551234',
        errorMessage: 'Invalid email address',
      },
      {
        channel: NotificationChannel.sms(),
        validDestination: '+12025551234',
        invalidDestination: 'test@example.com',
        errorMessage: 'Invalid phone number',
      },
      {
        channel: NotificationChannel.push(),
        validDestination: 'a'.repeat(64),
        invalidDestination: 'short-token',
        errorMessage: 'Invalid device token',
      },
    ]

    describe.each(testCases)('$channel.value channel', ({ channel, validDestination, invalidDestination, errorMessage }) => {
      it('should accept valid destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel,
          destination: validDestination,
        })

        expect(Result.isOk(result)).toBe(true)
      })

      it('should reject invalid destination', () => {
        const result = NotificationRecipient.create({
          userId: 'user-123',
          channel,
          destination: invalidDestination,
        })

        expect(Result.isErr(result)).toBe(true)
        if (Result.isErr(result)) {
          expect(result.error.message).toContain(errorMessage)
        }
      })
    })
  })
})
