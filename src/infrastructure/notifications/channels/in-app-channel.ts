/**
 * In-App Channel
 *
 * Stores notifications in Supabase for in-app display.
 * Uses Supabase Realtime for live updates.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import {
  type NotificationChannel,
  type NotificationData,
  type NotificationSendResult,
  ChannelError,
  ChannelErrorCodes,
} from '../types'

const NOTIFICATIONS_TABLE = 'notifications'

/**
 * In-app channel interface
 */
export interface IInAppChannel {
  send(notification: NotificationData): Promise<Result<NotificationSendResult, ChannelError>>
  markAsRead(notificationId: string, userId: string): Promise<Result<void, ChannelError>>
  markAllAsRead(userId: string): Promise<Result<number, ChannelError>>
  getUnreadCount(userId: string): Promise<number>
}

/**
 * In-app channel implementation
 */
export class InAppChannel implements IInAppChannel {
  private readonly client: SupabaseClient
  private readonly channel: NotificationChannel = 'in_app'

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Send (store) an in-app notification
   */
  async send(notification: NotificationData): Promise<Result<NotificationSendResult, ChannelError>> {
    try {
      const { data, error } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .insert({
          user_id: notification.userId,
          type: notification.type,
          channel: 'in_app',
          priority: notification.priority ?? 'normal',
          title: notification.title,
          body: notification.body,
          data: notification.data ?? {},
          status: 'delivered',
          delivered_at: new Date().toISOString(),
          scheduled_for: notification.scheduledFor?.toISOString(),
        })
        .select('id')
        .single()

      if (error) {
        console.error('[InAppChannel] Save failed:', error)
        return Result.fail(
          new ChannelError(
            `Failed to save notification: ${error.message}`,
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok({
        success: true,
        channel: this.channel,
        messageId: data?.id,
        timestamp: new Date(),
      })
    } catch (error) {
      console.error('[InAppChannel] send error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to save notification',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<Result<void, ChannelError>> {
    try {
      const { error } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .update({
          status: 'read',
          read_at: new Date().toISOString(),
        })
        .eq('id', notificationId)
        .eq('user_id', userId)

      if (error) {
        return Result.fail(
          new ChannelError(
            `Failed to mark notification as read: ${error.message}`,
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[InAppChannel] markAsRead error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to mark notification as read',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<Result<number, ChannelError>> {
    try {
      const { data, error } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .update({
          status: 'read',
          read_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('channel', 'in_app')
        .is('read_at', null)
        .select('id')

      if (error) {
        return Result.fail(
          new ChannelError(
            `Failed to mark notifications as read: ${error.message}`,
            ChannelErrorCodes.SEND_FAILED,
            this.channel
          )
        )
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[InAppChannel] markAllAsRead error:', error)
      return Result.fail(
        new ChannelError(
          error instanceof Error ? error.message : 'Failed to mark notifications as read',
          ChannelErrorCodes.SEND_FAILED,
          this.channel
        )
      )
    }
  }

  /**
   * Get unread notification count for a user
   */
  async getUnreadCount(userId: string): Promise<number> {
    try {
      const { count, error } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('channel', 'in_app')
        .is('read_at', null)

      if (error) {
        console.error('[InAppChannel] getUnreadCount error:', error)
        return 0
      }

      return count ?? 0
    } catch (error) {
      console.error('[InAppChannel] getUnreadCount error:', error)
      return 0
    }
  }
}

/**
 * Create an in-app channel instance
 */
export function createInAppChannel(client: SupabaseClient): InAppChannel {
  return new InAppChannel(client)
}
