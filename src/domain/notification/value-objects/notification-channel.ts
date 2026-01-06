/**
 * NotificationChannel Value Object
 *
 * Represents the delivery channel for a notification.
 * Supports email, SMS, in-app, and push notifications.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const NOTIFICATION_CHANNELS = ['email', 'sms', 'in_app', 'push'] as const

export type NotificationChannelType = (typeof NOTIFICATION_CHANNELS)[number]

interface ChannelMetadata {
  readonly label: string
  readonly description: string
  readonly supportsRichContent: boolean
  readonly requiresVerification: boolean
  readonly maxLength: number | null
}

const CHANNEL_METADATA: Record<NotificationChannelType, ChannelMetadata> = {
  email: {
    label: 'Email',
    description: 'Email notification',
    supportsRichContent: true,
    requiresVerification: true,
    maxLength: null,
  },
  sms: {
    label: 'SMS',
    description: 'Text message notification',
    supportsRichContent: false,
    requiresVerification: true,
    maxLength: 160,
  },
  in_app: {
    label: 'In-App',
    description: 'In-application notification',
    supportsRichContent: true,
    requiresVerification: false,
    maxLength: null,
  },
  push: {
    label: 'Push',
    description: 'Push notification',
    supportsRichContent: false,
    requiresVerification: false,
    maxLength: 256,
  },
}

export class NotificationChannel {
  private readonly _value: NotificationChannelType

  private constructor(value: NotificationChannelType) {
    this._value = value
  }

  get value(): NotificationChannelType {
    return this._value
  }

  get metadata(): ChannelMetadata {
    return CHANNEL_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get supportsRichContent(): boolean {
    return this.metadata.supportsRichContent
  }

  get requiresVerification(): boolean {
    return this.metadata.requiresVerification
  }

  get maxLength(): number | null {
    return this.metadata.maxLength
  }

  static create(value: string): Result<NotificationChannel, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Channel is required', 'channel'))
    }

    const normalized = value.toLowerCase().trim() as NotificationChannelType

    if (!NOTIFICATION_CHANNELS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid channel: ${value}. Valid channels: ${NOTIFICATION_CHANNELS.join(', ')}`,
          'channel'
        )
      )
    }

    return Result.ok(new NotificationChannel(normalized))
  }

  /**
   * Create from string (alias for create, for mapper compatibility)
   */
  static fromString(value: string): Result<NotificationChannel, ValidationError> {
    return NotificationChannel.create(value)
  }

  // Factory methods
  static email(): NotificationChannel {
    return new NotificationChannel('email')
  }

  static sms(): NotificationChannel {
    return new NotificationChannel('sms')
  }

  static inApp(): NotificationChannel {
    return new NotificationChannel('in_app')
  }

  static push(): NotificationChannel {
    return new NotificationChannel('push')
  }

  // Predicates
  isEmail(): boolean {
    return this._value === 'email'
  }

  isSms(): boolean {
    return this._value === 'sms'
  }

  isInApp(): boolean {
    return this._value === 'in_app'
  }

  isPush(): boolean {
    return this._value === 'push'
  }

  equals(other: NotificationChannel): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
