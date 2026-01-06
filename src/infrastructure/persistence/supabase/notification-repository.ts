/**
 * Notification Repository (Supabase Implementation)
 *
 * Implements INotificationRepository using Supabase as the data store.
 */

import { Result } from '@/domain/shared/types'
import { Notification } from '@/domain/notification/aggregates/notification'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import { type NotificationStatusType } from '@/domain/notification/value-objects/notification-status'
import { type NotificationChannelType } from '@/domain/notification/value-objects/notification-channel'
import {
  type INotificationRepository,
  type NotificationFilterOptions,
  type NotificationSortOptions,
  type PaginatedNotifications,
  NotificationPersistenceError,
} from '@/domain/notification/repositories'
import {
  NotificationMapper,
  type NotificationPersistenceData,
} from '../mappers/notification-mapper'
import { BaseSupabaseRepository, type IEventDispatcher } from './base-repository'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'

const NOTIFICATIONS_TABLE = 'notifications'

/**
 * Supabase implementation of Notification Repository
 */
export class NotificationSupabaseRepository
  extends BaseSupabaseRepository<Notification>
  implements INotificationRepository
{
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher?: IEventDispatcher
  ) {
    super(client, eventDispatcher)
  }

  async findById(id: NotificationId): Promise<Notification | null> {
    const { data, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*')
      .eq('id', id.value)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        return null
      }
      console.error('findById error:', error)
      return null
    }

    if (!data) {
      return null
    }

    return NotificationMapper.toDomain(data as NotificationPersistenceData)
  }

  async findByUserId(
    userId: string,
    options?: {
      filters?: NotificationFilterOptions
      sort?: NotificationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedNotifications> {
    const page = options?.page ?? 1
    const limit = options?.limit ?? 20
    const offset = (page - 1) * limit

    let builder = this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact' })
      .eq('user_id', userId)

    // Apply filters
    if (options?.filters) {
      builder = this.applyFilters(builder, options.filters)
    }

    // Apply sorting
    if (options?.sort) {
      const column = this.mapSortField(options.sort.field)
      builder = builder.order(column, { ascending: options.sort.direction === 'asc' })
    } else {
      builder = builder.order('created_at', { ascending: false })
    }

    // Apply pagination
    builder = builder.range(offset, offset + limit - 1)

    const { data, count, error } = await builder

    if (error) {
      console.error('findByUserId error:', error)
      return { notifications: [], total: 0, page, limit, hasMore: false }
    }

    const notifications = (data ?? [])
      .map((row) => NotificationMapper.toDomain(row as NotificationPersistenceData))
      .filter((n): n is Notification => n !== null)

    const total = count ?? 0

    return {
      notifications,
      total,
      page,
      limit,
      hasMore: offset + notifications.length < total,
    }
  }

  async findPending(limit: number = 10): Promise<Notification[]> {
    const { data, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findPending error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => NotificationMapper.toDomain(row as NotificationPersistenceData))
      .filter((n): n is Notification => n !== null)
  }

  async findReadyForRetry(limit: number = 10): Promise<Notification[]> {
    const now = new Date().toISOString()

    const { data, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*')
      .eq('status', 'failed')
      .lte('next_retry_at', now)
      .lt('retry_count', 3)
      .order('next_retry_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findReadyForRetry error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => NotificationMapper.toDomain(row as NotificationPersistenceData))
      .filter((n): n is Notification => n !== null)
  }

  async findFailedForRetry(limit: number = 10): Promise<Notification[]> {
    const { data, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*')
      .eq('status', 'failed')
      .lt('retry_count', 3)
      .order('failed_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('findFailedForRetry error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => NotificationMapper.toDomain(row as NotificationPersistenceData))
      .filter((n): n is Notification => n !== null)
  }

  async findByCorrelationId(_correlationId: string): Promise<Notification[]> {
    // Correlation ID not stored in current schema
    return []
  }

  async findBySourceEventId(_sourceEventId: string): Promise<Notification[]> {
    // Source event ID not stored in current schema
    return []
  }

  async exists(id: NotificationId): Promise<boolean> {
    const { count, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('id', id.value)

    if (error) {
      console.error('exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  async save(notification: Notification): Promise<Result<void, NotificationPersistenceError>> {
    try {
      const insertData = NotificationMapper.toInsert(notification)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(NOTIFICATIONS_TABLE) as any).insert(insertData)

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to save notification: ${error.message}`))
      }

      // Dispatch domain events
      await this.dispatchEvents(notification)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to save notification: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async update(notification: Notification): Promise<Result<void, NotificationPersistenceError>> {
    try {
      const updateData = NotificationMapper.toUpdate(notification)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error, data: updateResult } = await (this.client.from(NOTIFICATIONS_TABLE) as any)
        .update(updateData)
        .eq('id', notification.id.value)
        .eq('version', notification.version - 1) // Optimistic locking - prevent lost updates
        .select()

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to update notification: ${error.message}`))
      }

      // Check if update affected any rows (optimistic locking failure)
      if (!updateResult || updateResult.length === 0) {
        return Result.fail(
          new NotificationPersistenceError(
            'Notification was modified by another operation. Please refresh and try again.'
          )
        )
      }

      // Dispatch domain events
      await this.dispatchEvents(notification)

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to update notification: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async delete(id: NotificationId): Promise<Result<void, NotificationPersistenceError>> {
    try {
      // Soft delete by marking status
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(NOTIFICATIONS_TABLE) as any)
        .delete()
        .eq('id', id.value)

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to delete notification: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to delete notification: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async countByUser(userId: string, filters?: NotificationFilterOptions): Promise<number> {
    let builder = this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (filters) {
      builder = this.applyFilters(builder, filters)
    }

    const { count, error } = await builder

    if (error) {
      console.error('countByUser error:', error)
      return 0
    }

    return count ?? 0
  }

  async countByStatus(status: NotificationStatusType): Promise<number> {
    const { count, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('status', status)

    if (error) {
      console.error('countByStatus error:', error)
      return 0
    }

    return count ?? 0
  }

  async getStats(userId: string): Promise<{
    total: number
    pending: number
    sent: number
    delivered: number
    failed: number
    byChannel: Record<NotificationChannelType, number>
  }> {
    // Get total
    const { count: total } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    // Get counts by status
    const statuses = ['pending', 'sent', 'delivered', 'failed'] as const
    const byCounts: Record<string, number> = {}

    for (const status of statuses) {
      const { count } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', status)
      byCounts[status] = count ?? 0
    }

    // Get counts by channel
    const channels: NotificationChannelType[] = ['email', 'sms', 'in_app', 'push']
    const byChannel: Record<string, number> = {}

    for (const channel of channels) {
      const { count } = await this.client
        .from(NOTIFICATIONS_TABLE)
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('notification_type', channel)
      byChannel[channel] = count ?? 0
    }

    return {
      total: total ?? 0,
      pending: byCounts['pending'] ?? 0,
      sent: byCounts['sent'] ?? 0,
      delivered: byCounts['delivered'] ?? 0,
      failed: byCounts['failed'] ?? 0,
      byChannel: byChannel as Record<NotificationChannelType, number>,
    }
  }

  async bulkUpdateStatus(
    ids: NotificationId[],
    status: NotificationStatusType
  ): Promise<Result<void, NotificationPersistenceError>> {
    try {
      const idValues = ids.map((id) => id.value)

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(NOTIFICATIONS_TABLE) as any)
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .in('id', idValues)

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to bulk update: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to bulk update: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  async findExpired(_limit: number = 10): Promise<Notification[]> {
    // This would need an expires_at column which doesn't exist in current schema
    return []
  }

  /**
   * Find unread notifications for a user
   */
  async findUnreadByUserId(userId: string): Promise<Notification[]> {
    const { data, error } = await this.client
      .from(NOTIFICATIONS_TABLE)
      .select('*')
      .eq('user_id', userId)
      .eq('read', false)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('findUnreadByUserId error:', error)
      return []
    }

    return (data ?? [])
      .map((row) => NotificationMapper.toDomain(row as NotificationPersistenceData))
      .filter((n): n is Notification => n !== null)
  }

  /**
   * Get count of unread notifications for a user
   */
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

  /**
   * Mark a notification as read
   */
  async markAsRead(id: NotificationId): Promise<Result<void, NotificationPersistenceError>> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(NOTIFICATIONS_TABLE) as any)
        .update({
          read: true,
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', id.value)

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to mark as read: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to mark as read: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  /**
   * Mark all notifications as read for a user
   */
  async markAllAsRead(userId: string): Promise<Result<void, NotificationPersistenceError>> {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (this.client.from(NOTIFICATIONS_TABLE) as any)
        .update({
          read: true,
          read_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId)
        .eq('read', false)

      if (error) {
        return Result.fail(new NotificationPersistenceError(`Failed to mark all as read: ${error.message}`))
      }

      return Result.ok(undefined)
    } catch (error) {
      return Result.fail(
        new NotificationPersistenceError(
          `Failed to mark all as read: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  // ============ Private Helpers ============

  /**
   * Apply filter options to query builder
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private applyFilters(query: any, filters: NotificationFilterOptions): any {
    if (filters.userId) {
      query = query.eq('user_id', filters.userId)
    }

    if (filters.channel) {
      if (Array.isArray(filters.channel)) {
        query = query.in('notification_type', filters.channel)
      } else {
        query = query.eq('notification_type', filters.channel)
      }
    }

    if (filters.status) {
      if (Array.isArray(filters.status)) {
        query = query.in('status', filters.status)
      } else {
        query = query.eq('status', filters.status)
      }
    }

    if (filters.priority) {
      if (Array.isArray(filters.priority)) {
        query = query.in('priority', filters.priority)
      } else {
        query = query.eq('priority', filters.priority)
      }
    }

    if (filters.templateId) {
      query = query.eq('template_id', filters.templateId)
    }

    if (filters.createdAfter) {
      query = query.gte('created_at', filters.createdAfter.toISOString())
    }

    if (filters.createdBefore) {
      query = query.lte('created_at', filters.createdBefore.toISOString())
    }

    return query
  }

  /**
   * Map sort field to database column
   */
  private mapSortField(
    field: 'createdAt' | 'scheduledFor' | 'priority' | 'status' | 'attemptCount'
  ): string {
    const fieldMap: Record<string, string> = {
      createdAt: 'created_at',
      scheduledFor: 'created_at', // No scheduled_for in schema
      priority: 'priority',
      status: 'status',
      attemptCount: 'retry_count',
    }
    return fieldMap[field] || 'created_at'
  }
}
