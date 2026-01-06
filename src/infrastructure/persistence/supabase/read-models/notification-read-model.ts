/**
 * Notification Read Model Implementation
 *
 * Implements INotificationReadModel using optimized Supabase queries.
 * Following CQRS principles, this provides read-only access to notification data
 * without loading full aggregates.
 */

import type {
  INotificationReadModel,
  NotificationStatsDTO,
} from '@/application/shared/read-models/notification-read-model.interface'
import type { SupabaseServerClient, SupabaseAdminClient } from '../client'

const NOTIFICATIONS_TABLE = 'notifications'

export class SupabaseNotificationReadModel implements INotificationReadModel {
  constructor(private readonly client: SupabaseServerClient | SupabaseAdminClient) {}

  async getUnreadCount(userId: string): Promise<number> {
    const { count, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)

    if (error) {
      console.error('getUnreadCount error:', error)
      return 0
    }

    return count ?? 0
  }

  async getNotificationStats(userId: string): Promise<NotificationStatsDTO> {
    // Get unread count
    const { count: unreadCount, error: unreadError } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('read', false)

    if (unreadError) {
      console.error('getNotificationStats unread count error:', unreadError)
    }

    // Get total count
    const { count: totalCount, error: totalError } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (totalError) {
      console.error('getNotificationStats total count error:', totalError)
    }

    // Get most recent notification
    const { data: recentData, error: recentError } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (recentError && recentError.code !== 'PGRST116') {
      console.error('getNotificationStats recent notification error:', recentError)
    }

    const lastNotificationAt = recentData
      ? new Date((recentData as { created_at: string }).created_at)
      : null

    return {
      unreadCount: unreadCount ?? 0,
      totalCount: totalCount ?? 0,
      lastNotificationAt,
    }
  }
}

export function createNotificationReadModel(
  client: SupabaseServerClient | SupabaseAdminClient
): INotificationReadModel {
  return new SupabaseNotificationReadModel(client)
}
