/**
 * SMS Channel
 *
 * Sends SMS notifications using Termii API.
 * Termii is a Nigerian SMS gateway provider.
 */

import { Result } from '@/domain/shared/types'
import {
  type NotificationChannel,
  type SmsNotificationData,
  type NotificationSendResult,
  ChannelError,
  ChannelErrorCodes,
} from '../types'

/**
 * SMS channel interface
 */
export interface ISmsChannel {
  send(notification: SmsNotificationData): Promise<Result<NotificationSendResult, ChannelError>>
  sendOtp(phone: string, otp: string): Promise<Result<NotificationSendResult, ChannelError>>
}

/**
 * SMS channel configuration
 */
export interface SmsChannelConfig {
  readonly apiKey: string
  readonly senderId: string
  readonly baseUrl: string
}

/**
 * Termii API response
 */
interface TermiiResponse {
  readonly code?: string
  readonly message_id?: string
  readonly message?: string
  readonly balance?: number
}

/**
 * SMS channel implementation using Termii
 */
export class SmsChannel implements ISmsChannel {
  private readonly apiKey: string
  private readonly senderId: string
  private readonly baseUrl: string
  private readonly channel: NotificationChannel = 'sms'

  constructor(config?: Partial<SmsChannelConfig>) {
    this.apiKey = config?.apiKey ?? process.env.TERMII_API_KEY ?? ''
    this.senderId = config?.senderId ?? 'Doculet'
    this.baseUrl = config?.baseUrl ?? 'https://api.ng.termii.com/api'
  }

  /**
   * Check if the channel is configured
   */
  isConfigured(): boolean {
    return Boolean(this.apiKey)
  }

  /**
   * Send an SMS notification
   */
  async send(notification: SmsNotificationData): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!this.isConfigured()) {
      console.error('[SmsChannel] SMS service not configured')
      return Result.fail(
        new ChannelError(
          'SMS service is not configured',
          ChannelErrorCodes.SERVICE_UNAVAILABLE,
          this.channel
        )
      )
    }

    if (!notification.recipientPhone) {
      return Result.fail(
        new ChannelError(
          'Recipient phone number is required',
          ChannelErrorCodes.INVALID_RECIPIENT,
          this.channel
        )
      )
    }

    try {
      const normalizedPhone = this.normalizePhoneNumber(notification.recipientPhone)
      const message = this.formatMessage(notification)

      const response = await fetch(`${this.baseUrl}/sms/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: this.apiKey,
          to: normalizedPhone,
          from: this.senderId,
          sms: message,
          type: 'plain',
          channel: 'generic',
        }),
      })

      const data = (await response.json()) as TermiiResponse

      if (!response.ok || (data.code && data.code !== 'ok')) {
        console.error('[SmsChannel] Send failed:', data)
        return Result.fail(
          new ChannelError(
            data.message || 'Failed to send SMS',
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok({
        success: true,
        channel: this.channel,
        messageId: data.message_id,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('[SmsChannel] send error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to send SMS',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Send an OTP via SMS
   */
  async sendOtp(phone: string, _otp: string): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!this.isConfigured()) {
      return Result.fail(
        new ChannelError(
          'SMS service is not configured',
          ChannelErrorCodes.SERVICE_UNAVAILABLE,
          this.channel
        )
      )
    }

    try {
      const normalizedPhone = this.normalizePhoneNumber(phone)

      const response = await fetch(`${this.baseUrl}/sms/otp/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          api_key: this.apiKey,
          to: normalizedPhone,
          from: this.senderId,
          message_type: 'NUMERIC',
          pin_type: 'NUMERIC',
          pin_length: 6,
          pin_attempts: 3,
          pin_time_to_live: 10,
          channel: 'generic',
        }),
      })

      const data = (await response.json()) as TermiiResponse

      if (!response.ok || (data.code && data.code !== 'ok')) {
        console.error('[SmsChannel] OTP send failed:', data)
        return Result.fail(
          new ChannelError(
            data.message || 'Failed to send OTP',
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok({
        success: true,
        channel: this.channel,
        messageId: data.message_id,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('[SmsChannel] sendOtp error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to send OTP',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Normalize phone number to international format
   */
  private normalizePhoneNumber(phone: string): string {
    // Remove all non-digit characters
    let cleaned = phone.replace(/\D/g, '')

    // Handle Nigerian numbers
    if (cleaned.startsWith('0') && cleaned.length === 11) {
      // Convert 08012345678 to 234812345678
      cleaned = '234' + cleaned.substring(1)
    } else if (cleaned.startsWith('234') && cleaned.length === 13) {
      // Already in correct format
    } else if (cleaned.length === 10) {
      // Assume Nigerian without leading 0
      cleaned = '234' + cleaned
    }

    return cleaned
  }

  /**
   * Format message for SMS (max 160 chars for single SMS)
   */
  private formatMessage(notification: SmsNotificationData): string {
    // Combine title and body - message used for further processing
    let message = notification.title
      ? `${notification.title}: ${notification.body}`
      : notification.body

    // Truncate if too long (leave room for "..." if truncated)
    if (message.length > 160) {
      message = message.substring(0, 157) + '...'
    }

    return message
  }
}

/**
 * Create an SMS channel instance
 */
export function createSmsChannel(config?: Partial<SmsChannelConfig>): SmsChannel {
  return new SmsChannel(config)
}
