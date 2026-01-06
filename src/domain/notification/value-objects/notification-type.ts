/**
 * Notification Type Value Object
 *
 * Represents the type/category of notification.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const NOTIFICATION_TYPES = [
  // Verification
  'verification_started',
  'verification_completed',
  'verification_failed',
  // Document
  'document_uploaded',
  'document_verified',
  'document_expired',
  // Payment
  'payment_received',
  'payment_failed',
  'low_balance',
  'subscription_renewed',
  'subscription_expiring',
  'subscription_expired',
  // Sponsorship
  'sponsor_invitation',
  'sponsorship_accepted',
  'sponsorship_rejected',
  'attestation_required',
  'attestation_completed',
  // University
  'application_submitted',
  'application_approved',
  'application_rejected',
  'enrollment_confirmed',
  // Account
  'welcome',
  'profile_updated',
  'password_changed',
  'security_alert',
  // System
  'system_announcement',
  'maintenance_scheduled',
] as const

export type NotificationTypeValue = (typeof NOTIFICATION_TYPES)[number]

export type NotificationCategory =
  | 'verification'
  | 'document'
  | 'payment'
  | 'sponsorship'
  | 'university'
  | 'account'
  | 'system'

const TYPE_CATEGORIES: Record<NotificationTypeValue, NotificationCategory> = {
  verification_started: 'verification',
  verification_completed: 'verification',
  verification_failed: 'verification',
  document_uploaded: 'document',
  document_verified: 'document',
  document_expired: 'document',
  payment_received: 'payment',
  payment_failed: 'payment',
  low_balance: 'payment',
  subscription_renewed: 'payment',
  subscription_expiring: 'payment',
  subscription_expired: 'payment',
  sponsor_invitation: 'sponsorship',
  sponsorship_accepted: 'sponsorship',
  sponsorship_rejected: 'sponsorship',
  attestation_required: 'sponsorship',
  attestation_completed: 'sponsorship',
  application_submitted: 'university',
  application_approved: 'university',
  application_rejected: 'university',
  enrollment_confirmed: 'university',
  welcome: 'account',
  profile_updated: 'account',
  password_changed: 'account',
  security_alert: 'account',
  system_announcement: 'system',
  maintenance_scheduled: 'system',
}

const TYPE_PRIORITIES: Record<NotificationTypeValue, 'low' | 'normal' | 'high' | 'urgent'> = {
  verification_started: 'normal',
  verification_completed: 'high',
  verification_failed: 'high',
  document_uploaded: 'low',
  document_verified: 'normal',
  document_expired: 'high',
  payment_received: 'normal',
  payment_failed: 'high',
  low_balance: 'normal',
  subscription_renewed: 'normal',
  subscription_expiring: 'high',
  subscription_expired: 'urgent',
  sponsor_invitation: 'high',
  sponsorship_accepted: 'high',
  sponsorship_rejected: 'normal',
  attestation_required: 'high',
  attestation_completed: 'normal',
  application_submitted: 'normal',
  application_approved: 'high',
  application_rejected: 'high',
  enrollment_confirmed: 'high',
  welcome: 'normal',
  profile_updated: 'low',
  password_changed: 'high',
  security_alert: 'urgent',
  system_announcement: 'normal',
  maintenance_scheduled: 'normal',
}

export class NotificationType {
  private readonly _value: NotificationTypeValue

  private constructor(value: NotificationTypeValue) {
    this._value = value
  }

  get value(): NotificationTypeValue {
    return this._value
  }

  get category(): NotificationCategory {
    return TYPE_CATEGORIES[this._value]
  }

  get priority(): 'low' | 'normal' | 'high' | 'urgent' {
    return TYPE_PRIORITIES[this._value]
  }

  get isUrgent(): boolean {
    return this.priority === 'urgent'
  }

  get isHighPriority(): boolean {
    return this.priority === 'high' || this.priority === 'urgent'
  }

  static create(value: string): Result<NotificationType, ValidationError> {
    if (!NOTIFICATION_TYPES.includes(value as NotificationTypeValue)) {
      return Result.fail(
        new ValidationError(
          `Invalid type: ${value}. Must be one of: ${NOTIFICATION_TYPES.join(', ')}`,
          'NotificationType'
        )
      )
    }
    return Result.ok(new NotificationType(value as NotificationTypeValue))
  }

  // Factory methods for common types
  static verificationCompleted(): NotificationType {
    return new NotificationType('verification_completed')
  }

  static paymentReceived(): NotificationType {
    return new NotificationType('payment_received')
  }

  static sponsorInvitation(): NotificationType {
    return new NotificationType('sponsor_invitation')
  }

  static welcome(): NotificationType {
    return new NotificationType('welcome')
  }

  static securityAlert(): NotificationType {
    return new NotificationType('security_alert')
  }

  equals(other: NotificationType): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: NotificationTypeValue; category: NotificationCategory; priority: string } {
    return {
      value: this._value,
      category: this.category,
      priority: this.priority,
    }
  }
}
