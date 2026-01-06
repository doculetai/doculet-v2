/**
 * Notification Repository Interface
 *
 * Defines the contract for Notification persistence operations.
 */

import { Result } from '@/domain/shared/types'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'
import { Notification } from '../aggregates/notification'
import { NotificationId } from '../value-objects/notification-id'
import type { NotificationStatusType } from '../value-objects/notification-status'
import type { NotificationChannelType } from '../value-objects/notification-channel'
import type { NotificationPriorityType } from '../value-objects/notification-priority'

export interface NotificationFilterOptions {
  userId?: string
  channel?: NotificationChannelType | NotificationChannelType[]
  status?: NotificationStatusType | NotificationStatusType[]
  priority?: NotificationPriorityType | NotificationPriorityType[]
  templateId?: string
  createdAfter?: Date
  createdBefore?: Date
  scheduledBefore?: Date
  isExpired?: boolean
  correlationId?: string
}

export interface NotificationSortOptions {
  field: 'createdAt' | 'scheduledFor' | 'priority' | 'status' | 'attemptCount'
  direction: 'asc' | 'desc'
}

export interface PaginatedNotifications {
  notifications: Notification[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export class NotificationNotFoundError extends NotFoundError {
  constructor(id: string) {
    super('Notification', id)
  }
}

export class NotificationPersistenceError extends DatabaseError {
  constructor(message: string, cause?: unknown) {
    super(message, cause)
  }
}

export interface INotificationRepository {
  /**
   * Find a notification by ID
   * Returns null if not found (consistent with other repositories)
   */
  findById(id: NotificationId): Promise<Notification | null>

  /**
   * Find notifications by user ID with optional filtering
   */
  findByUserId(
    userId: string,
    options?: {
      filters?: NotificationFilterOptions
      sort?: NotificationSortOptions
      page?: number
      limit?: number
    }
  ): Promise<PaginatedNotifications>

  /**
   * Find unread notifications for a user
   */
  findUnreadByUserId(userId: string): Promise<Notification[]>

  /**
   * Get count of unread notifications for a user
   */
  getUnreadCount(userId: string): Promise<number>

  /**
   * Mark a notification as read
   */
  markAsRead(id: NotificationId): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Mark all notifications as read for a user
   */
  markAllAsRead(userId: string): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Find notifications pending to be sent (for queue processing)
   * Returns notifications that are ready to send based on schedule and status
   */
  findPending(limit?: number): Promise<Notification[]>

  /**
   * Find notifications that are scheduled for retry
   * Returns notifications where nextRetryAt <= now
   */
  findReadyForRetry(limit?: number): Promise<Notification[]>

  /**
   * Find failed notifications that haven't exhausted retries
   */
  findFailedForRetry(limit?: number): Promise<Notification[]>

  /**
   * Find notifications by correlation ID (for tracking related notifications)
   */
  findByCorrelationId(correlationId: string): Promise<Notification[]>

  /**
   * Find notifications by source event ID
   */
  findBySourceEventId(sourceEventId: string): Promise<Notification[]>

  /**
   * Check if a notification exists
   */
  exists(id: NotificationId): Promise<boolean>

  /**
   * Save a new notification
   */
  save(notification: Notification): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Update an existing notification
   */
  update(notification: Notification): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Delete a notification (soft delete)
   */
  delete(id: NotificationId): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Count notifications by user
   */
  countByUser(userId: string, filters?: NotificationFilterOptions): Promise<number>

  /**
   * Count notifications by status
   */
  countByStatus(status: NotificationStatusType): Promise<number>

  /**
   * Get notification statistics for a user
   */
  getStats(userId: string): Promise<{
    total: number
    pending: number
    sent: number
    delivered: number
    failed: number
    byChannel: Record<NotificationChannelType, number>
  }>

  /**
   * Bulk update notification statuses (for queue processing)
   */
  bulkUpdateStatus(
    ids: NotificationId[],
    status: NotificationStatusType
  ): Promise<Result<void, NotificationPersistenceError>>

  /**
   * Find expired notifications that need to be cleaned up
   */
  findExpired(limit?: number): Promise<Notification[]>
}
