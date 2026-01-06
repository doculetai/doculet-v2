/**
 * NotificationType Value Object Tests
 */

import { describe, it, expect } from 'vitest'
import { NotificationType, NOTIFICATION_TYPES, type NotificationCategory } from '../notification-type'
import { Result } from '@/domain/shared/types'

describe('NotificationType', () => {
  describe('create', () => {
    it('should create valid notification type', () => {
      const result = NotificationType.create('welcome')

      expect(Result.isOk(result)).toBe(true)
      if (Result.isOk(result)) {
        expect(result.value.value).toBe('welcome')
      }
    })

    it('should fail for invalid notification type', () => {
      const result = NotificationType.create('invalid_type')

      expect(Result.isErr(result)).toBe(true)
      if (Result.isErr(result)) {
        expect(result.error.message).toContain('Invalid type')
      }
    })

    it('should fail for empty string', () => {
      const result = NotificationType.create('')

      expect(Result.isErr(result)).toBe(true)
    })
  })

  describe('factory methods', () => {
    it('should create verificationCompleted type', () => {
      const type = NotificationType.verificationCompleted()

      expect(type.value).toBe('verification_completed')
      expect(type.category).toBe('verification')
    })

    it('should create paymentReceived type', () => {
      const type = NotificationType.paymentReceived()

      expect(type.value).toBe('payment_received')
      expect(type.category).toBe('payment')
    })

    it('should create sponsorInvitation type', () => {
      const type = NotificationType.sponsorInvitation()

      expect(type.value).toBe('sponsor_invitation')
      expect(type.category).toBe('sponsorship')
    })

    it('should create welcome type', () => {
      const type = NotificationType.welcome()

      expect(type.value).toBe('welcome')
      expect(type.category).toBe('account')
    })

    it('should create securityAlert type', () => {
      const type = NotificationType.securityAlert()

      expect(type.value).toBe('security_alert')
      expect(type.category).toBe('account')
    })
  })

  describe('categories', () => {
    describe('verification category', () => {
      const verificationTypes = ['verification_started', 'verification_completed', 'verification_failed']

      it.each(verificationTypes)('%s should be in verification category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('verification')
        }
      })
    })

    describe('document category', () => {
      const documentTypes = ['document_uploaded', 'document_verified', 'document_expired']

      it.each(documentTypes)('%s should be in document category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('document')
        }
      })
    })

    describe('payment category', () => {
      const paymentTypes = [
        'payment_received',
        'payment_failed',
        'low_balance',
        'subscription_renewed',
        'subscription_expiring',
        'subscription_expired',
      ]

      it.each(paymentTypes)('%s should be in payment category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('payment')
        }
      })
    })

    describe('sponsorship category', () => {
      const sponsorshipTypes = [
        'sponsor_invitation',
        'sponsorship_accepted',
        'sponsorship_rejected',
        'attestation_required',
        'attestation_completed',
      ]

      it.each(sponsorshipTypes)('%s should be in sponsorship category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('sponsorship')
        }
      })
    })

    describe('university category', () => {
      const universityTypes = [
        'application_submitted',
        'application_approved',
        'application_rejected',
        'enrollment_confirmed',
      ]

      it.each(universityTypes)('%s should be in university category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('university')
        }
      })
    })

    describe('account category', () => {
      const accountTypes = ['welcome', 'profile_updated', 'password_changed', 'security_alert']

      it.each(accountTypes)('%s should be in account category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('account')
        }
      })
    })

    describe('system category', () => {
      const systemTypes = ['system_announcement', 'maintenance_scheduled']

      it.each(systemTypes)('%s should be in system category', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.category).toBe('system')
        }
      })
    })
  })

  describe('priority', () => {
    describe('urgent priority', () => {
      const urgentTypes = ['subscription_expired', 'security_alert']

      it.each(urgentTypes)('%s should have urgent priority', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('urgent')
          expect(result.value.isUrgent).toBe(true)
          expect(result.value.isHighPriority).toBe(true)
        }
      })
    })

    describe('high priority', () => {
      const highTypes = [
        'verification_completed',
        'verification_failed',
        'document_expired',
        'payment_failed',
        'subscription_expiring',
        'sponsor_invitation',
        'sponsorship_accepted',
        'attestation_required',
        'application_approved',
        'application_rejected',
        'enrollment_confirmed',
        'password_changed',
      ]

      it.each(highTypes)('%s should have high priority', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('high')
          expect(result.value.isUrgent).toBe(false)
          expect(result.value.isHighPriority).toBe(true)
        }
      })
    })

    describe('normal priority', () => {
      const normalTypes = [
        'verification_started',
        'document_verified',
        'payment_received',
        'low_balance',
        'subscription_renewed',
        'sponsorship_rejected',
        'attestation_completed',
        'application_submitted',
        'welcome',
        'system_announcement',
        'maintenance_scheduled',
      ]

      it.each(normalTypes)('%s should have normal priority', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('normal')
          expect(result.value.isUrgent).toBe(false)
          expect(result.value.isHighPriority).toBe(false)
        }
      })
    })

    describe('low priority', () => {
      const lowTypes = ['document_uploaded', 'profile_updated']

      it.each(lowTypes)('%s should have low priority', (typeValue) => {
        const result = NotificationType.create(typeValue)
        if (Result.isOk(result)) {
          expect(result.value.priority).toBe('low')
          expect(result.value.isUrgent).toBe(false)
          expect(result.value.isHighPriority).toBe(false)
        }
      })
    })
  })

  describe('isUrgent', () => {
    it('should return true only for urgent priority types', () => {
      const securityAlert = NotificationType.securityAlert()
      expect(securityAlert.isUrgent).toBe(true)

      const welcome = NotificationType.welcome()
      expect(welcome.isUrgent).toBe(false)
    })
  })

  describe('isHighPriority', () => {
    it('should return true for high and urgent priority types', () => {
      const securityAlert = NotificationType.securityAlert()
      expect(securityAlert.isHighPriority).toBe(true)

      const verificationCompleted = NotificationType.verificationCompleted()
      expect(verificationCompleted.isHighPriority).toBe(true)

      const welcome = NotificationType.welcome()
      expect(welcome.isHighPriority).toBe(false)
    })
  })

  describe('equals', () => {
    it('should return true for equal types', () => {
      const type1 = NotificationType.welcome()
      const type2 = NotificationType.welcome()

      expect(type1.equals(type2)).toBe(true)
    })

    it('should return false for different types', () => {
      const type1 = NotificationType.welcome()
      const type2 = NotificationType.securityAlert()

      expect(type1.equals(type2)).toBe(false)
    })
  })

  describe('toString', () => {
    it('should return the type value as string', () => {
      const type = NotificationType.welcome()
      expect(type.toString()).toBe('welcome')
    })
  })

  describe('toJSON', () => {
    it('should return object with value, category, and priority', () => {
      const type = NotificationType.securityAlert()
      const json = type.toJSON()

      expect(json).toEqual({
        value: 'security_alert',
        category: 'account',
        priority: 'urgent',
      })
    })

    it('should serialize correctly with JSON.stringify', () => {
      const type = NotificationType.welcome()
      const jsonString = JSON.stringify({ type })

      expect(JSON.parse(jsonString)).toEqual({
        type: {
          value: 'welcome',
          category: 'account',
          priority: 'normal',
        },
      })
    })
  })

  describe('NOTIFICATION_TYPES constant', () => {
    it('should contain all notification types', () => {
      // Verification types
      expect(NOTIFICATION_TYPES).toContain('verification_started')
      expect(NOTIFICATION_TYPES).toContain('verification_completed')
      expect(NOTIFICATION_TYPES).toContain('verification_failed')

      // Document types
      expect(NOTIFICATION_TYPES).toContain('document_uploaded')
      expect(NOTIFICATION_TYPES).toContain('document_verified')
      expect(NOTIFICATION_TYPES).toContain('document_expired')

      // Payment types
      expect(NOTIFICATION_TYPES).toContain('payment_received')
      expect(NOTIFICATION_TYPES).toContain('payment_failed')
      expect(NOTIFICATION_TYPES).toContain('low_balance')
      expect(NOTIFICATION_TYPES).toContain('subscription_renewed')
      expect(NOTIFICATION_TYPES).toContain('subscription_expiring')
      expect(NOTIFICATION_TYPES).toContain('subscription_expired')

      // Sponsorship types
      expect(NOTIFICATION_TYPES).toContain('sponsor_invitation')
      expect(NOTIFICATION_TYPES).toContain('sponsorship_accepted')
      expect(NOTIFICATION_TYPES).toContain('sponsorship_rejected')
      expect(NOTIFICATION_TYPES).toContain('attestation_required')
      expect(NOTIFICATION_TYPES).toContain('attestation_completed')

      // University types
      expect(NOTIFICATION_TYPES).toContain('application_submitted')
      expect(NOTIFICATION_TYPES).toContain('application_approved')
      expect(NOTIFICATION_TYPES).toContain('application_rejected')
      expect(NOTIFICATION_TYPES).toContain('enrollment_confirmed')

      // Account types
      expect(NOTIFICATION_TYPES).toContain('welcome')
      expect(NOTIFICATION_TYPES).toContain('profile_updated')
      expect(NOTIFICATION_TYPES).toContain('password_changed')
      expect(NOTIFICATION_TYPES).toContain('security_alert')

      // System types
      expect(NOTIFICATION_TYPES).toContain('system_announcement')
      expect(NOTIFICATION_TYPES).toContain('maintenance_scheduled')
    })

    it('should have correct total count', () => {
      expect(NOTIFICATION_TYPES.length).toBe(27)
    })
  })

  describe('all types should have valid category', () => {
    const validCategories: NotificationCategory[] = [
      'verification',
      'document',
      'payment',
      'sponsorship',
      'university',
      'account',
      'system',
    ]

    it.each(NOTIFICATION_TYPES)('%s should have a valid category', (typeValue) => {
      const result = NotificationType.create(typeValue)
      if (Result.isOk(result)) {
        expect(validCategories).toContain(result.value.category)
      }
    })
  })

  describe('all types should have valid priority', () => {
    const validPriorities = ['low', 'normal', 'high', 'urgent']

    it.each(NOTIFICATION_TYPES)('%s should have a valid priority', (typeValue) => {
      const result = NotificationType.create(typeValue)
      if (Result.isOk(result)) {
        expect(validPriorities).toContain(result.value.priority)
      }
    })
  })
})
