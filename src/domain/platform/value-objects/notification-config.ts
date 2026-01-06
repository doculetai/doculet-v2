/**
 * Notification Configuration Value Object
 *
 * Value object for notification channel settings.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type NotificationChannel = 'email' | 'sms' | 'push'

export interface NotificationConfigProps {
  emailNotificationsEnabled: boolean
  smsNotificationsEnabled: boolean
  pushNotificationsEnabled: boolean
  defaultNotificationChannels: NotificationChannel[]
}

export class NotificationConfig {
  private constructor(
    public readonly emailNotificationsEnabled: boolean,
    public readonly smsNotificationsEnabled: boolean,
    public readonly pushNotificationsEnabled: boolean,
    public readonly defaultNotificationChannels: NotificationChannel[]
  ) {}

  static create(
    props: NotificationConfigProps
  ): Result<NotificationConfig, ValidationError> {
    // Validate default channels
    const validChannels: NotificationChannel[] = ['email', 'sms', 'push']
    for (const channel of props.defaultNotificationChannels) {
      if (!validChannels.includes(channel)) {
        return Result.fail(
          new ValidationError(
            `Invalid notification channel: ${channel}. Must be one of: ${validChannels.join(', ')}`
          )
        )
      }
    }

    // Ensure at least one channel is enabled if default channels are specified
    if (props.defaultNotificationChannels.length > 0) {
      const hasEnabledChannel =
        (props.emailNotificationsEnabled && props.defaultNotificationChannels.includes('email')) ||
        (props.smsNotificationsEnabled && props.defaultNotificationChannels.includes('sms')) ||
        (props.pushNotificationsEnabled && props.defaultNotificationChannels.includes('push'))

      if (!hasEnabledChannel) {
        return Result.fail(
          new ValidationError(
            'At least one default notification channel must be enabled'
          )
        )
      }
    }

    return Result.ok(
      new NotificationConfig(
        props.emailNotificationsEnabled,
        props.smsNotificationsEnabled,
        props.pushNotificationsEnabled,
        [...props.defaultNotificationChannels] // Create a copy
      )
    )
  }

  static fromJSON(data: unknown): Result<NotificationConfig, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Invalid notification config data'))
    }

    const props = data as Partial<NotificationConfigProps>

    return NotificationConfig.create({
      emailNotificationsEnabled: props.emailNotificationsEnabled ?? true,
      smsNotificationsEnabled: props.smsNotificationsEnabled ?? false,
      pushNotificationsEnabled: props.pushNotificationsEnabled ?? false,
      defaultNotificationChannels: props.defaultNotificationChannels || ['email'],
    })
  }

  toJSON(): NotificationConfigProps {
    return {
      emailNotificationsEnabled: this.emailNotificationsEnabled,
      smsNotificationsEnabled: this.smsNotificationsEnabled,
      pushNotificationsEnabled: this.pushNotificationsEnabled,
      defaultNotificationChannels: [...this.defaultNotificationChannels],
    }
  }

  equals(other: NotificationConfig): boolean {
    if (
      this.emailNotificationsEnabled !== other.emailNotificationsEnabled ||
      this.smsNotificationsEnabled !== other.smsNotificationsEnabled ||
      this.pushNotificationsEnabled !== other.pushNotificationsEnabled ||
      this.defaultNotificationChannels.length !== other.defaultNotificationChannels.length
    ) {
      return false
    }

    return this.defaultNotificationChannels.every((channel) =>
      other.defaultNotificationChannels.includes(channel)
    )
  }
}

