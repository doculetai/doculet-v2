/**
 * NotificationChannel Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationChannel, NOTIFICATION_CHANNELS } from '../notification-channel'
import { Result } from '@/domain/shared/types'

describe('NotificationChannel', () => {
  describe('create', () => {
    it('should create email channel', () => {
      const result = NotificationChannel.create('email')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('email')
        expect(result.value.isEmail()).toBe(true)
      }
    })

    it('should create sms channel', () => {
      const result = NotificationChannel.create('sms')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('sms')
        expect(result.value.isSms()).toBe(true)
      }
    })

    it('should create in_app channel', () => {
      const result = NotificationChannel.create('in_app')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('in_app')
        expect(result.value.isInApp()).toBe(true)
      }
    })

    it('should create push channel', () => {
      const result = NotificationChannel.create('push')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('push')
        expect(result.value.isPush()).toBe(true)
      }
    })

    it('should normalize case and whitespace', () => {
      const result = NotificationChannel.create('  EMAIL  ')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('email')
      }
    })

    it('should fail for empty string', () => {
      const result = NotificationChannel.create('')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Channel is required')
      }
    })

    it('should fail for null value', () => {
      const result = NotificationChannel.create(null as unknown as string)

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toBe('Channel is required')
      }
    })

    it('should fail for invalid channel', () => {
      const result = NotificationChannel.create('telegram')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid channel')
        expect(result.error.message).toContain('telegram')
      }
    })
  })

  describe('fromString', () => {
    it('should create channel from string (alias for create)', () => {
      const result = NotificationChannel.fromString('email')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('email')
      }
    })
  })

  describe('factory methods', () => {
    it('should create email channel', () => {
      const channel = NotificationChannel.email()
      expect(channel.value).toBe('email')
      expect(channel.isEmail()).toBe(true)
    })

    it('should create sms channel', () => {
      const channel = NotificationChannel.sms()
      expect(channel.value).toBe('sms')
      expect(channel.isSms()).toBe(true)
    })

    it('should create in_app channel', () => {
      const channel = NotificationChannel.inApp()
      expect(channel.value).toBe('in_app')
      expect(channel.isInApp()).toBe(true)
    })

    it('should create push channel', () => {
      const channel = NotificationChannel.push()
      expect(channel.value).toBe('push')
      expect(channel.isPush()).toBe(true)
    })
  })

  describe('predicates', () => {
    it('isEmail should only return true for email channel', () => {
      expect(NotificationChannel.email().isEmail()).toBe(true)
      expect(NotificationChannel.sms().isEmail()).toBe(false)
      expect(NotificationChannel.inApp().isEmail()).toBe(false)
      expect(NotificationChannel.push().isEmail()).toBe(false)
    })

    it('isSms should only return true for sms channel', () => {
      expect(NotificationChannel.email().isSms()).toBe(false)
      expect(NotificationChannel.sms().isSms()).toBe(true)
      expect(NotificationChannel.inApp().isSms()).toBe(false)
      expect(NotificationChannel.push().isSms()).toBe(false)
    })

    it('isInApp should only return true for in_app channel', () => {
      expect(NotificationChannel.email().isInApp()).toBe(false)
      expect(NotificationChannel.sms().isInApp()).toBe(false)
      expect(NotificationChannel.inApp().isInApp()).toBe(true)
      expect(NotificationChannel.push().isInApp()).toBe(false)
    })

    it('isPush should only return true for push channel', () => {
      expect(NotificationChannel.email().isPush()).toBe(false)
      expect(NotificationChannel.sms().isPush()).toBe(false)
      expect(NotificationChannel.inApp().isPush()).toBe(false)
      expect(NotificationChannel.push().isPush()).toBe(true)
    })
  })

  describe('metadata', () => {
    describe('email channel', () => {
      it('should have correct metadata', () => {
        const channel = NotificationChannel.email()

        expect(channel.label).toBe('Email')
        expect(channel.supportsRichContent).toBe(true)
        expect(channel.requiresVerification).toBe(true)
        expect(channel.maxLength).toBeNull()
      })
    })

    describe('sms channel', () => {
      it('should have correct metadata', () => {
        const channel = NotificationChannel.sms()

        expect(channel.label).toBe('SMS')
        expect(channel.supportsRichContent).toBe(false)
        expect(channel.requiresVerification).toBe(true)
        expect(channel.maxLength).toBe(160)
      })
    })

    describe('in_app channel', () => {
      it('should have correct metadata', () => {
        const channel = NotificationChannel.inApp()

        expect(channel.label).toBe('In-App')
        expect(channel.supportsRichContent).toBe(true)
        expect(channel.requiresVerification).toBe(false)
        expect(channel.maxLength).toBeNull()
      })
    })

    describe('push channel', () => {
      it('should have correct metadata', () => {
        const channel = NotificationChannel.push()

        expect(channel.label).toBe('Push')
        expect(channel.supportsRichContent).toBe(false)
        expect(channel.requiresVerification).toBe(false)
        expect(channel.maxLength).toBe(256)
      })
    })
  })

  describe('equals', () => {
    it('should return true for equal channels', () => {
      const channel1 = NotificationChannel.email()
      const channel2 = NotificationChannel.email()

      expect(channel1.equals(channel2)).toBe(true)
    })

    it('should return false for different channels', () => {
      const channel1 = NotificationChannel.email()
      const channel2 = NotificationChannel.sms()

      expect(channel1.equals(channel2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the channel value as string', () => {
      expect(NotificationChannel.email().toString()).toBe('email')
      expect(NotificationChannel.sms().toString()).toBe('sms')
      expect(NotificationChannel.inApp().toString()).toBe('in_app')
      expect(NotificationChannel.push().toString()).toBe('push')
    })
  })

  describe('toJSON', () => {
    it('should return the channel value for JSON serialization', () => {
      const channel = NotificationChannel.email()

      expect(channel.toJSON()).toBe('email')
      expect(JSON.stringify({ channel })).toBe('{"channel":"email"}')
    })
  })

  describe('NOTIFICATION_CHANNELS constant', () => {
    it('should contain all valid channels', () => {
      expect(NOTIFICATION_CHANNELS).toContain('email')
      expect(NOTIFICATION_CHANNELS).toContain('sms')
      expect(NOTIFICATION_CHANNELS).toContain('in_app')
      expect(NOTIFICATION_CHANNELS).toContain('push')
      expect(NOTIFICATION_CHANNELS.length).toBe(4)
    })
  })

  describe('immutability', () => {
    it('should return the same metadata object reference', () => {
      const channel = NotificationChannel.email()
      const metadata1 = channel.metadata
      const metadata2 = channel.metadata

      expect(metadata1).toBe(metadata2)
    })
  })
})
