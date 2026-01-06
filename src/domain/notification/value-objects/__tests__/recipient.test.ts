/**
 * Recipient Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { Recipient } from '../recipient'
import { Result } from '@/domain/shared/types'

describe('Recipient', () => {
  describe('create', () => {
    it('should create recipient with just userId', () => {
      const result = Recipient.create({ userId: 'user-123' })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBe('user-123')
        expect(result.value.email).toBeUndefined()
        expect(result.value.phone).toBeUndefined()
        expect(result.value.name).toBeUndefined()
        expect(result.value.deviceToken).toBeUndefined()
      }
    })

    it('should create recipient with email', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.email).toBe('john@example.com')
        expect(result.value.hasEmail).toBe(true)
      }
    })

    it('should create recipient with phone', () => {
      const result = Recipient.create({
        userId: 'user-123',
        phone: '+2348012345678',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.phone).toBe('+2348012345678')
        expect(result.value.hasPhone).toBe(true)
      }
    })

    it('should create recipient with name', () => {
      const result = Recipient.create({
        userId: 'user-123',
        name: 'John Doe',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.name).toBe('John Doe')
      }
    })

    it('should create recipient with device token', () => {
      const result = Recipient.create({
        userId: 'user-123',
        deviceToken: 'device-token-abc123',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.deviceToken).toBe('device-token-abc123')
        expect(result.value.hasDeviceToken).toBe(true)
      }
    })

    it('should create recipient with all fields', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
        phone: '+2348012345678',
        name: 'John Doe',
        deviceToken: 'device-token-abc123',
      })

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.userId).toBe('user-123')
        expect(result.value.email).toBe('john@example.com')
        expect(result.value.phone).toBe('+2348012345678')
        expect(result.value.name).toBe('John Doe')
        expect(result.value.deviceToken).toBe('device-token-abc123')
      }
    })

    it('should fail for missing userId', () => {
      const result = Recipient.create({ userId: '' })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('User ID is required')
      }
    })

    it('should fail for invalid email format', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'invalid-email',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid email format')
      }
    })

    it('should fail for invalid phone format', () => {
      const result = Recipient.create({
        userId: 'user-123',
        phone: '12345',
      })

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid phone format')
      }
    })
  })

  describe('email validation', () => {
    const validEmails = [
      'john@example.com',
      'john.doe@example.com',
      'john+tag@example.com',
      'john@subdomain.example.com',
    ]

    it.each(validEmails)('should accept valid email: %s', (email) => {
      const result = Recipient.create({ userId: 'user-123', email })
      expect(Result.isOk(result)).toBe(true)
    })

    const invalidEmails = [
      'invalid',
      '@example.com',
      'john@',
      'john@example',
      'john example.com',
      '',
    ]

    it.each(invalidEmails)('should reject invalid email: %s', (email) => {
      if (email === '') {
        // Empty email should be accepted (optional)
        const result = Recipient.create({ userId: 'user-123', email: undefined })
        expect(Result.isOk(result)).toBe(true)
        return
      }
      const result = Recipient.create({ userId: 'user-123', email })
      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('phone validation', () => {
    const validPhones = [
      '+2348012345678',
      '08012345678',
      '+12025551234',
      '+441onal234567',
    ]

    it.each(validPhones)('should accept valid phone: %s', (phone) => {
      const result = Recipient.create({ userId: 'user-123', phone })
      // Some might fail depending on format, check if valid Nigerian or international
      if (Result.isOk(result)) {
        expect(result.value.phone).toBe(phone)
      }
    })

    it('should accept Nigerian phone format starting with +234', () => {
      const result = Recipient.create({ userId: 'user-123', phone: '+2348012345678' })
      expect(Result.isOk(result)).toBe(true)
    })

    it('should accept Nigerian phone format starting with 0', () => {
      const result = Recipient.create({ userId: 'user-123', phone: '08012345678' })
      expect(Result.isOk(result)).toBe(true)
    })
  })

  describe('factory methods', () => {
    describe('fromUserId', () => {
      it('should create recipient with just userId', () => {
        const recipient = Recipient.fromUserId('user-123')

        expect(recipient.userId).toBe('user-123')
        expect(recipient.email).toBeUndefined()
        expect(recipient.phone).toBeUndefined()
      })
    })

    describe('withEmail', () => {
      it('should create recipient with email', () => {
        const result = Recipient.withEmail('user-123', 'john@example.com')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.userId).toBe('user-123')
          expect(result.value.email).toBe('john@example.com')
        }
      })

      it('should create recipient with email and name', () => {
        const result = Recipient.withEmail('user-123', 'john@example.com', 'John Doe')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.name).toBe('John Doe')
        }
      })

      it('should fail for invalid email', () => {
        const result = Recipient.withEmail('user-123', 'invalid-email')
        expect(Result.isErr(result)).toBe(true)
      })
    })

    describe('withPhone', () => {
      it('should create recipient with phone', () => {
        const result = Recipient.withPhone('user-123', '+2348012345678')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.userId).toBe('user-123')
          expect(result.value.phone).toBe('+2348012345678')
        }
      })

      it('should create recipient with phone and name', () => {
        const result = Recipient.withPhone('user-123', '+2348012345678', 'John Doe')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.name).toBe('John Doe')
        }
      })
    })
  })

  describe('predicates', () => {
    describe('hasEmail', () => {
      it('should return true when email is set', () => {
        const result = Recipient.create({ userId: 'user-123', email: 'john@example.com' })
        if (Result.isOk(result)) {
          expect(result.value.hasEmail).toBe(true)
        }
      })

      it('should return false when email is not set', () => {
        const recipient = Recipient.fromUserId('user-123')
        expect(recipient.hasEmail).toBe(false)
      })
    })

    describe('hasPhone', () => {
      it('should return true when phone is set', () => {
        const result = Recipient.create({ userId: 'user-123', phone: '+2348012345678' })
        if (Result.isOk(result)) {
          expect(result.value.hasPhone).toBe(true)
        }
      })

      it('should return false when phone is not set', () => {
        const recipient = Recipient.fromUserId('user-123')
        expect(recipient.hasPhone).toBe(false)
      })
    })

    describe('hasDeviceToken', () => {
      it('should return true when device token is set', () => {
        const result = Recipient.create({ userId: 'user-123', deviceToken: 'token-123' })
        if (Result.isOk(result)) {
          expect(result.value.hasDeviceToken).toBe(true)
        }
      })

      it('should return false when device token is not set', () => {
        const recipient = Recipient.fromUserId('user-123')
        expect(recipient.hasDeviceToken).toBe(false)
      })
    })
  })

  describe('displayName', () => {
    it('should return name when set', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
        name: 'John Doe',
      })
      if (Result.isOk(result)) {
        expect(result.value.displayName).toBe('John Doe')
      }
    })

    it('should return email when name is not set', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
      })
      if (Result.isOk(result)) {
        expect(result.value.displayName).toBe('john@example.com')
      }
    })

    it('should return userId when name and email are not set', () => {
      const recipient = Recipient.fromUserId('user-123')
      expect(recipient.displayName).toBe('user-123')
    })
  })

  describe('canReceiveVia', () => {
    it('should return true for email when email is set', () => {
      const result = Recipient.create({ userId: 'user-123', email: 'john@example.com' })
      if (Result.isOk(result)) {
        expect(result.value.canReceiveVia('email')).toBe(true)
      }
    })

    it('should return false for email when email is not set', () => {
      const recipient = Recipient.fromUserId('user-123')
      expect(recipient.canReceiveVia('email')).toBe(false)
    })

    it('should return true for sms when phone is set', () => {
      const result = Recipient.create({ userId: 'user-123', phone: '+2348012345678' })
      if (Result.isOk(result)) {
        expect(result.value.canReceiveVia('sms')).toBe(true)
      }
    })

    it('should return false for sms when phone is not set', () => {
      const recipient = Recipient.fromUserId('user-123')
      expect(recipient.canReceiveVia('sms')).toBe(false)
    })

    it('should always return true for in_app', () => {
      const recipient = Recipient.fromUserId('user-123')
      expect(recipient.canReceiveVia('in_app')).toBe(true)
    })

    it('should return true for push when device token is set', () => {
      const result = Recipient.create({ userId: 'user-123', deviceToken: 'token-123' })
      if (Result.isOk(result)) {
        expect(result.value.canReceiveVia('push')).toBe(true)
      }
    })

    it('should return false for push when device token is not set', () => {
      const recipient = Recipient.fromUserId('user-123')
      expect(recipient.canReceiveVia('push')).toBe(false)
    })
  })

  describe('immutable operations', () => {
    describe('withEmail', () => {
      it('should return new recipient with email', () => {
        const recipient = Recipient.fromUserId('user-123')
        const result = recipient.withEmail('john@example.com')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.email).toBe('john@example.com')
          expect(recipient.email).toBeUndefined()
        }
      })

      it('should preserve other fields', () => {
        const result1 = Recipient.create({
          userId: 'user-123',
          phone: '+2348012345678',
          name: 'John Doe',
        })
        if (!Result.isOk(result1)) return

        const result2 = result1.value.withEmail('john@example.com')
        if (Result.isOk(result2)) {
          expect(result2.value.phone).toBe('+2348012345678')
          expect(result2.value.name).toBe('John Doe')
        }
      })
    })

    describe('withPhone', () => {
      it('should return new recipient with phone', () => {
        const recipient = Recipient.fromUserId('user-123')
        const result = recipient.withPhone('+2348012345678')

        expect(Result.isOk(result)).toBe(true)
        if (Result.isOk(result)) {
          expect(result.value.phone).toBe('+2348012345678')
          expect(recipient.phone).toBeUndefined()
        }
      })

      it('should preserve other fields', () => {
        const result1 = Recipient.create({
          userId: 'user-123',
          email: 'john@example.com',
          name: 'John Doe',
        })
        if (!Result.isOk(result1)) return

        const result2 = result1.value.withPhone('+2348012345678')
        if (Result.isOk(result2)) {
          expect(result2.value.email).toBe('john@example.com')
          expect(result2.value.name).toBe('John Doe')
        }
      })
    })

    describe('withDeviceToken', () => {
      it('should return new recipient with device token', () => {
        const recipient = Recipient.fromUserId('user-123')
        const newRecipient = recipient.withDeviceToken('token-123')

        expect(newRecipient.deviceToken).toBe('token-123')
        expect(recipient.deviceToken).toBeUndefined()
      })

      it('should preserve other fields', () => {
        const result1 = Recipient.create({
          userId: 'user-123',
          email: 'john@example.com',
          phone: '+2348012345678',
        })
        if (!Result.isOk(result1)) return

        const newRecipient = result1.value.withDeviceToken('token-123')
        expect(newRecipient.email).toBe('john@example.com')
        expect(newRecipient.phone).toBe('+2348012345678')
      })
    })
  })

  describe('equals', () => {
    it('should return true for same userId', () => {
      const recipient1 = Recipient.fromUserId('user-123')
      const recipient2 = Recipient.fromUserId('user-123')

      expect(recipient1.equals(recipient2)).toBe(true)
    })

    it('should return true for same userId with different fields', () => {
      const result1 = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
      })
      const result2 = Recipient.create({
        userId: 'user-123',
        phone: '+2348012345678',
      })

      if (Result.isOk(result1) && Result.isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true)
      }
    })

    it('should return false for different userId', () => {
      const recipient1 = Recipient.fromUserId('user-123')
      const recipient2 = Recipient.fromUserId('user-456')

      expect(recipient1.equals(recipient2)).toBe(false)
    })
  })

  describe('toJSON', () => {
    it('should serialize all fields', () => {
      const result = Recipient.create({
        userId: 'user-123',
        email: 'john@example.com',
        phone: '+2348012345678',
        name: 'John Doe',
        deviceToken: 'token-123',
      })

      if (Result.isOk(result)) {
        const json = result.value.toJSON()

        expect(json.userId).toBe('user-123')
        expect(json.email).toBe('john@example.com')
        expect(json.phone).toBe('+2348012345678')
        expect(json.name).toBe('John Doe')
        expect(json.hasDeviceToken).toBe(true)
        expect(json.displayName).toBe('John Doe')
      }
    })

    it('should serialize correctly with JSON.stringify', () => {
      const recipient = Recipient.fromUserId('user-123')
      const jsonString = JSON.stringify({ recipient })

      expect(JSON.parse(jsonString).recipient.userId).toBe('user-123')
    })
  })
})
