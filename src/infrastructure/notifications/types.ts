/**
 * Notification Infrastructure Types
 *
 * Type definitions for notification services and channels.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Notification channel types
 */
export type NotificationChannel = 'email' | 'sms' | 'push' | 'in_app'

/**
 * Notification priority levels
 */
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent'

/**
 * Notification status
 */
export type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'read'

/**
 * Notification types for templates
 */
export type NotificationType =
  | 'welcome'
  | 'magic_link'
  | 'password_reset'
  | 'email_verification'
  | 'document_verified'
  | 'document_rejected'
  | 'login_alert'
  | 'new_device'
  | 'sponsorship_invitation'
  | 'sponsorship_accepted'
  | 'attestation_request'
  | 'payment_received'
  | 'payment_failed'
  | 'otp'

/**
 * Channel error codes
 */
export const ChannelErrorCodes = {
  INVALID_RECIPIENT: 'INVALID_RECIPIENT',
  TEMPLATE_NOT_FOUND: 'TEMPLATE_NOT_FOUND',
  RENDER_FAILED: 'RENDER_FAILED',
  SEND_FAILED: 'SEND_FAILED',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type ChannelErrorCode = (typeof ChannelErrorCodes)[keyof typeof ChannelErrorCodes]

/**
 * Channel error
 */
export class ChannelError extends DomainError {
  readonly code: ChannelErrorCode
  readonly channel?: NotificationChannel

  constructor(
    message: string,
    code: ChannelErrorCode = ChannelErrorCodes.UNKNOWN_ERROR,
    channel?: NotificationChannel
  ) {
    super(message)
    this.code = code
    this.channel = channel
    this.name = 'ChannelError'
  }
}

/**
 * Push subscription data
 */
export interface PushSubscription {
  readonly userId: string
  readonly endpoint: string
  readonly keys: {
    readonly p256dh: string
    readonly auth: string
  }
  readonly userAgent?: string
  readonly createdAt: Date
}

/**
 * Base notification data
 */
export interface NotificationData {
  readonly type: NotificationType
  readonly userId: string
  readonly recipientEmail?: string
  readonly recipientPhone?: string
  readonly title: string
  readonly body: string
  readonly data?: Record<string, unknown>
  readonly priority?: NotificationPriority
  readonly scheduledFor?: Date
  readonly pushSubscriptions?: PushSubscription[]
}

/**
 * Email notification data
 */
export interface EmailNotificationData extends NotificationData {
  readonly recipientEmail: string
  readonly replyTo?: string
  readonly cc?: string[]
  readonly bcc?: string[]
  readonly attachments?: Array<{
    filename: string
    content: string
    contentType: string
  }>
}

/**
 * SMS notification data
 */
export interface SmsNotificationData extends NotificationData {
  readonly recipientPhone: string
}

/**
 * Push notification data
 */
export interface PushNotificationData extends NotificationData {
  readonly icon?: string
  readonly badge?: string
  readonly image?: string
  readonly actions?: Array<{
    action: string
    title: string
    icon?: string
  }>
  readonly tag?: string
  readonly requireInteraction?: boolean
}

/**
 * Notification send result
 */
export interface NotificationSendResult {
  readonly success: boolean
  readonly channel: NotificationChannel
  readonly messageId?: string
  readonly error?: string
  readonly timestamp: Date
}

/**
 * User notification preferences
 */
export interface NotificationPreferences {
  readonly email: {
    readonly enabled: boolean
    readonly digest: 'instant' | 'daily' | 'weekly' | 'never'
    readonly categories: Record<string, boolean>
  }
  readonly sms: {
    readonly enabled: boolean
    readonly categories: Record<string, boolean>
  }
  readonly push: {
    readonly enabled: boolean
    readonly categories: Record<string, boolean>
  }
  readonly inApp: {
    readonly enabled: boolean
  }
}

/**
 * Default notification preferences
 */
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  email: {
    enabled: true,
    digest: 'instant',
    categories: {
      security: true,
      documents: true,
      sponsorship: true,
      payments: true,
      marketing: true,
    },
  },
  sms: {
    enabled: false,
    categories: {
      security: true,
      otp: true,
    },
  },
  push: {
    enabled: true,
    categories: {
      security: true,
      documents: true,
      sponsorship: true,
    },
  },
  inApp: {
    enabled: true,
  },
}
