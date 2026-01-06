/**
 * Email Channel
 *
 * Sends email notifications using Resend.
 */

import { Resend } from 'resend'
import { Result } from '@/domain/shared/types'
import {
  type NotificationChannel,
  type EmailNotificationData,
  type NotificationSendResult,
  ChannelError,
  ChannelErrorCodes,
} from '../types'

/**
 * Email channel interface
 */
export interface IEmailChannel {
  send(notification: EmailNotificationData): Promise<Result<NotificationSendResult, ChannelError>>
  sendBatch(notifications: EmailNotificationData[]): Promise<Result<NotificationSendResult[], ChannelError>>
}

/**
 * Email channel configuration
 */
export interface EmailChannelConfig {
  readonly apiKey: string
  readonly fromEmail: string
  readonly fromName: string
  readonly replyTo?: string
}

/**
 * Email channel implementation using Resend
 */
export class EmailChannel implements IEmailChannel {
  private readonly client: Resend | null
  private readonly fromAddress: string
  private readonly replyTo?: string
  private readonly channel: NotificationChannel = 'email'

  constructor(config?: Partial<EmailChannelConfig>) {
    const apiKey = config?.apiKey ?? process.env.RESEND_API_KEY ?? ''
    const fromEmail = config?.fromEmail ?? process.env.FROM_EMAIL ?? 'noreply@doculet.com'
    const fromName = config?.fromName ?? process.env.FROM_NAME ?? 'Doculet'

    this.client = apiKey ? new Resend(apiKey) : null
    this.fromAddress = `${fromName} <${fromEmail}>`
    this.replyTo = config?.replyTo ?? process.env.REPLY_TO_EMAIL
  }

  /**
   * Check if the channel is configured
   */
  isConfigured(): boolean {
    return this.client !== null
  }

  /**
   * Send a single email notification
   */
  async send(notification: EmailNotificationData): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!this.client) {
      console.error('[EmailChannel] Email service not configured')
      return Result.fail(
        new ChannelError(
          'Email service is not configured',
          ChannelErrorCodes.SERVICE_UNAVAILABLE,
          this.channel
        )
      )
    }

    if (!notification.recipientEmail) {
      return Result.fail(
        new ChannelError(
          'Recipient email is required',
          ChannelErrorCodes.INVALID_RECIPIENT,
          this.channel
        )
      )
    }

    try {
      const result = await this.client.emails.send({
        from: this.fromAddress,
        to: notification.recipientEmail,
        subject: notification.title,
        html: this.formatHtmlBody(notification),
        text: notification.body,
        replyTo: notification.replyTo ?? this.replyTo,
        cc: notification.cc,
        bcc: notification.bcc,
        attachments: notification.attachments?.map((att) => ({
          filename: att.filename,
          content: att.content,
          contentType: att.contentType,
        })),
        tags: [{ name: 'type', value: notification.type }],
      })

      if (result.error) {
        console.error('[EmailChannel] Send failed:', result.error)
        return Result.fail(
          new ChannelError(
            result.error.message || 'Failed to send email',
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok({
        success: true,
        channel: this.channel,
        messageId: result.data?.id,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('[EmailChannel] send error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to send email',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Send multiple email notifications
   */
  async sendBatch(
    notifications: EmailNotificationData[]
  ): Promise<Result<NotificationSendResult[], ChannelError>> {
    const results: NotificationSendResult[] = []

    // Process in batches of 10 for concurrency control
    const batchSize = 10

    for (let i = 0; i < notifications.length; i += batchSize) {
      const batch = notifications.slice(i, i + batchSize)
      const batchResults = await Promise.all(
        batch.map(async (notification) => {
          const result = await this.send(notification)
          if (Result.isOk(result)) {
            return result.value
          }
          return {
            success: false,
            channel: this.channel,
            error: result.error.message,
            timestamp: new Date(),
          } as NotificationSendResult
        })
      )
      results.push(...batchResults)
    }

    return Result.ok(results)
  }

  /**
   * Format HTML body with basic styling
   */
  private formatHtmlBody(notification: EmailNotificationData): string {
    // If body already contains HTML tags, return as-is
    if (notification.body.includes('<')) {
      return notification.body
    }

    // Otherwise, wrap in basic template
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px;">
    <h1 style="color: #1a1a1a; margin-bottom: 20px;">${notification.title}</h1>
    <div style="white-space: pre-wrap;">${notification.body}</div>
  </div>
  <footer style="margin-top: 20px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px;">
    <p>This email was sent by Doculet. If you did not request this email, please ignore it.</p>
  </footer>
</body>
</html>
    `.trim()
  }
}

/**
 * Create an email channel instance
 */
export function createEmailChannel(config?: Partial<EmailChannelConfig>): EmailChannel {
  return new EmailChannel(config)
}
