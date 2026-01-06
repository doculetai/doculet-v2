/**
 * Push Channel
 *
 * Sends web push notifications using the Web Push API.
 */

import { Result } from '@/domain/shared/types'
import {
  type NotificationChannel,
  type PushNotificationData,
  type NotificationSendResult,
  type PushSubscription,
  ChannelError,
  ChannelErrorCodes,
} from '../types'

/**
 * Push channel interface
 */
export interface IPushChannel {
  send(
    notification: PushNotificationData,
    subscription: PushSubscription
  ): Promise<Result<NotificationSendResult, ChannelError>>
  sendToAll(
    notification: PushNotificationData,
    subscriptions: PushSubscription[]
  ): Promise<Result<NotificationSendResult[], ChannelError>>
}

/**
 * Push channel configuration
 */
export interface PushChannelConfig {
  readonly vapidPublicKey: string
  readonly vapidPrivateKey: string
  readonly vapidSubject: string
}

/**
 * Web Push payload
 */
interface WebPushPayload {
  readonly title: string
  readonly body: string
  readonly icon?: string
  readonly badge?: string
  readonly image?: string
  readonly tag?: string
  readonly data?: Record<string, unknown>
  readonly actions?: Array<{
    action: string
    title: string
    icon?: string
  }>
  readonly requireInteraction?: boolean
}

/**
 * Push channel implementation using Web Push API
 */
export class PushChannel implements IPushChannel {
  private readonly vapidPublicKey: string
  private readonly vapidPrivateKey: string
  private readonly vapidSubject: string
  private readonly channel: NotificationChannel = 'push'

  constructor(config?: Partial<PushChannelConfig>) {
    this.vapidPublicKey = config?.vapidPublicKey ?? process.env.VAPID_PUBLIC_KEY ?? ''
    this.vapidPrivateKey = config?.vapidPrivateKey ?? process.env.VAPID_PRIVATE_KEY ?? ''
    this.vapidSubject = config?.vapidSubject ?? process.env.VAPID_SUBJECT ?? 'mailto:support@doculet.com'
  }

  /**
   * Check if the channel is configured
   */
  isConfigured(): boolean {
    return Boolean(this.vapidPublicKey && this.vapidPrivateKey)
  }

  /**
   * Send a push notification to a single subscription
   */
  async send(
    notification: PushNotificationData,
    subscription: PushSubscription
  ): Promise<Result<NotificationSendResult, ChannelError>> {
    if (!this.isConfigured()) {
      console.error('[PushChannel] Push service not configured')
      return Result.fail(
        new ChannelError(
          'Push service is not configured',
          ChannelErrorCodes.SERVICE_UNAVAILABLE,
          this.channel
        )
      )
    }

    try {
      const payload: WebPushPayload = {
        title: notification.title,
        body: notification.body,
        icon: notification.icon ?? '/logo.svg',
        badge: notification.badge ?? '/badge.svg',
        image: notification.image,
        tag: notification.tag ?? notification.type,
        data: {
          ...notification.data,
          type: notification.type,
          userId: notification.userId,
          timestamp: Date.now(),
        },
        actions: notification.actions,
        requireInteraction: notification.requireInteraction ?? notification.priority === 'urgent',
      }

      // Create JWT for VAPID authentication
      const jwt = await this.createVapidJwt(subscription.endpoint)

      // Send the push notification
      const response = await fetch(subscription.endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Encoding': 'aes128gcm',
          Authorization: `vapid t=${jwt}, k=${this.vapidPublicKey}`,
          TTL: '86400', // 24 hours
          Urgency: this.mapPriorityToUrgency(notification.priority),
        },
        body: await this.encryptPayload(
          JSON.stringify(payload),
          subscription.keys.p256dh,
          subscription.keys.auth
        ),
      })

      if (!response.ok) {
        // Handle gone (410) - subscription is no longer valid
        if (response.status === 410) {
          return Result.fail(
            new ChannelError(
              'Push subscription is no longer valid',
              ChannelErrorCodes.INVALID_RECIPIENT,
              this.channel
            )
          )
        }

        return Result.fail(
          new ChannelError(
            `Push failed with status ${response.status}`,
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok({
        success: true,
        channel: this.channel,
        messageId: response.headers.get('Location') ?? undefined,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('[PushChannel] send error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to send push notification',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Send push notification to all subscriptions
   */
  async sendToAll(
    notification: PushNotificationData,
    subscriptions: PushSubscription[]
  ): Promise<Result<NotificationSendResult[], ChannelError>> {
    const results: NotificationSendResult[] = []

    // Process in parallel with concurrency limit
    const batchSize = 10

    for (let i = 0; i < subscriptions.length; i += batchSize) {
      const batch = subscriptions.slice(i, i + batchSize)
      const batchResults = await Promise.all(
        batch.map(async (subscription) => {
          const result = await this.send(notification, subscription)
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
   * Map notification priority to VAPID urgency
   */
  private mapPriorityToUrgency(
    priority?: 'low' | 'normal' | 'high' | 'urgent'
  ): 'very-low' | 'low' | 'normal' | 'high' {
    switch (priority) {
      case 'low':
        return 'low'
      case 'high':
        return 'high'
      case 'urgent':
        return 'high'
      default:
        return 'normal'
    }
  }

  /**
   * Create VAPID JWT for authentication
   * Note: This is a simplified implementation. In production, use web-push library.
   */
  private async createVapidJwt(endpoint: string): Promise<string> {
    // Extract the origin from the endpoint
    const url = new URL(endpoint)
    const audience = url.origin

    const header = {
      typ: 'JWT',
      alg: 'ES256',
    }

    const payload = {
      aud: audience,
      exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60, // 12 hours
      sub: this.vapidSubject,
    }

    // Note: Actual JWT signing requires crypto operations
    // This is a placeholder - use web-push library in production
    const headerB64 = btoa(JSON.stringify(header))
    const payloadB64 = btoa(JSON.stringify(payload))

    // Signature would be computed here with the private key
    // For now, return a placeholder
    return `${headerB64}.${payloadB64}.signature`
  }

  /**
   * Encrypt payload for push notification
   * Note: This is a simplified implementation. In production, use web-push library.
   */
  private async encryptPayload(
    payload: string,
    _p256dh: string,
    _auth: string
  ): Promise<string> {
    // Note: Actual encryption requires complex operations
    // This is a placeholder - use web-push library in production
    return payload
  }
}

/**
 * Create a push channel instance
 */
export function createPushChannel(config?: Partial<PushChannelConfig>): PushChannel {
  return new PushChannel(config)
}
