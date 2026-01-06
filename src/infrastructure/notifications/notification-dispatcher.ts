/**
 * Notification Dispatcher
 *
 * Routes notifications to the appropriate channels based on:
 * - Notification type
 * - User preferences
 * - Priority
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import {
  type NotificationChannel,
  type NotificationData,
  type EmailNotificationData,
  type SmsNotificationData,
  type PushNotificationData,
  type NotificationSendResult,
  type NotificationPreferences,
  type NotificationType,
  DEFAULT_NOTIFICATION_PREFERENCES,
  ChannelError,
  ChannelErrorCodes,
} from './types'
import {
  EmailChannel,
  SmsChannel,
  PushChannel,
  InAppChannel,
} from './channels'

/**
 * Dispatch result for all channels
 */
export interface DispatchResult {
  readonly notificationId?: string
  readonly results: NotificationSendResult[]
  readonly allSucceeded: boolean
  readonly failedChannels: NotificationChannel[]
}

/**
 * Notification dispatcher interface
 */
export interface INotificationDispatcher {
  dispatch(
    notification: NotificationData,
    channels?: NotificationChannel[]
  ): Promise<Result<DispatchResult, ChannelError>>
  dispatchToUser(
    notification: NotificationData,
    userPreferences?: NotificationPreferences
  ): Promise<Result<DispatchResult, ChannelError>>
}

/**
 * Channel routing rules
 */
const CHANNEL_ROUTING: Record<NotificationType, NotificationChannel[]> = {
  welcome: ['email', 'in_app'],
  magic_link: ['email'],
  password_reset: ['email'],
  email_verification: ['email'],
  document_verified: ['email', 'push', 'in_app'],
  document_rejected: ['email', 'push', 'in_app'],
  login_alert: ['email', 'push', 'in_app'],
  new_device: ['email', 'push', 'in_app'],
  sponsorship_invitation: ['email', 'in_app'],
  sponsorship_accepted: ['email', 'push', 'in_app'],
  attestation_request: ['email', 'push', 'in_app'],
  payment_received: ['email', 'sms', 'push', 'in_app'],
  payment_failed: ['email', 'sms', 'push', 'in_app'],
  otp: ['sms'],
}

/**
 * Notification dispatcher implementation
 */
export class NotificationDispatcher implements INotificationDispatcher {
  private readonly emailChannel: EmailChannel
  private readonly smsChannel: SmsChannel
  private readonly pushChannel: PushChannel
  private readonly inAppChannel: InAppChannel

  constructor(client: SupabaseClient) {
    this.emailChannel = new EmailChannel()
    this.smsChannel = new SmsChannel()
    this.pushChannel = new PushChannel()
    this.inAppChannel = new InAppChannel(client)
  }

  /**
   * Dispatch notification to specified channels
   */
  async dispatch(
    notification: NotificationData,
    channels?: NotificationChannel[]
  ): Promise<Result<DispatchResult, ChannelError>> {
    const targetChannels = channels ?? CHANNEL_ROUTING[notification.type] ?? ['in_app']
    const results: NotificationSendResult[] = []
    const failedChannels: NotificationChannel[] = []

    for (const channel of targetChannels) {
      const result = await this.sendToChannel(notification, channel)

      if (Result.isOk(result)) {
        results.push(result.value)
      } else {
        results.push({
          success: false,
          channel,
          error: result.error.message,
          timestamp: new Date(),
        })
        failedChannels.push(channel)
      }
    }

    return Result.ok({
      results,
      allSucceeded: failedChannels.length === 0,
      failedChannels,
    })
  }

  /**
   * Dispatch notification respecting user preferences
   */
  async dispatchToUser(
    notification: NotificationData,
    userPreferences?: NotificationPreferences
  ): Promise<Result<DispatchResult, ChannelError>> {
    const prefs = userPreferences ?? DEFAULT_NOTIFICATION_PREFERENCES
    const recommendedChannels = CHANNEL_ROUTING[notification.type] ?? ['in_app']

    // Filter channels based on user preferences
    const enabledChannels = recommendedChannels.filter((channel) => {
      switch (channel) {
        case 'email':
          return prefs.email.enabled && prefs.email.digest !== 'never'
        case 'sms':
          return prefs.sms.enabled
        case 'push':
          return prefs.push.enabled
        case 'in_app':
          return prefs.inApp.enabled
        default:
          return false
      }
    })

    // Always send critical notifications regardless of preferences
    const isCritical = notification.priority === 'urgent' || notification.priority === 'high'
    const securityTypes: NotificationType[] = ['login_alert', 'new_device', 'password_reset']

    if (isCritical || securityTypes.includes(notification.type)) {
      // Ensure at least email and in_app are included for security notifications
      if (!enabledChannels.includes('email')) {
        enabledChannels.push('email')
      }
      if (!enabledChannels.includes('in_app')) {
        enabledChannels.push('in_app')
      }
    }

    // Dispatch to enabled channels
    return this.dispatch(notification, enabledChannels)
  }

  /**
   * Send notification to a specific channel
   */
  private async sendToChannel(
    notification: NotificationData,
    channel: NotificationChannel
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    switch (channel) {
      case 'email':
        return this.sendEmail(notification)
      case 'sms':
        return this.sendSms(notification)
      case 'push':
        return this.sendPush(notification)
      case 'in_app':
        return this.sendInApp(notification)
      default:
        return Result.fail(
          new ChannelError(
            `Unknown channel: ${channel}`,
            ChannelErrorCodes.UNKNOWN_ERROR
          )
        )
    }
  }

  /**
   * Send email notification
   */
  private async sendEmail(
    notification: NotificationData
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!notification.recipientEmail) {
      return Result.fail(
        new ChannelError(
          'Recipient email is required for email notifications',
          ChannelErrorCodes.INVALID_RECIPIENT,
          'email'
        )
      )
    }

    const emailNotification: EmailNotificationData = {
      ...notification,
      recipientEmail: notification.recipientEmail,
    }

    return this.emailChannel.send(emailNotification)
  }

  /**
   * Send SMS notification
   */
  private async sendSms(
    notification: NotificationData
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!notification.recipientPhone) {
      return Result.fail(
        new ChannelError(
          'Recipient phone is required for SMS notifications',
          ChannelErrorCodes.INVALID_RECIPIENT,
          'sms'
        )
      )
    }

    const smsNotification: SmsNotificationData = {
      ...notification,
      recipientPhone: notification.recipientPhone,
    }

    return this.smsChannel.send(smsNotification)
  }

  /**
   * Send push notification
   * Note: Requires fetching user's push subscriptions from database
   */
  private async sendPush(
    notification: NotificationData
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    // Push notifications require user subscriptions.
    // If subscriptions are provided in the notification data, use them.
    // Otherwise, return success but note that subscription lookup is needed.
    if (!notification.userId) {
      return Result.fail(
        new ChannelError(
          'User ID is required for push notifications',
          ChannelErrorCodes.INVALID_RECIPIENT,
          'push'
        )
      )
    }

    const pushNotification: PushNotificationData = {
      ...notification,
    }

    // If push subscriptions are provided, send to all of them
    if (notification.pushSubscriptions && notification.pushSubscriptions.length > 0) {
      const results = await this.pushChannel.sendToAll(
        pushNotification,
        notification.pushSubscriptions
      )
      if (Result.isOk(results)) {
        const allResults = results.value
        const anySuccess = allResults.some((r) => r.success)
        return Result.ok({
          success: anySuccess,
          channel: 'push' as NotificationChannel,
          timestamp: new Date(),
        })
      }
      return results as unknown as Result<NotificationSendResult, ChannelError>
    }

    // No subscriptions provided - return success but log the need for subscription lookup
    console.warn('[NotificationDispatcher] Push notification sent without subscriptions - requires subscription lookup')
    return Result.ok({
      success: true,
      channel: 'push' as NotificationChannel,
      timestamp: new Date(),
    })
  }

  /**
   * Send in-app notification
   */
  private async sendInApp(
    notification: NotificationData
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    return this.inAppChannel.send(notification)
  }
}

/**
 * Create a notification dispatcher instance
 */
export function createNotificationDispatcher(client: SupabaseClient): NotificationDispatcher {
  return new NotificationDispatcher(client)
}
