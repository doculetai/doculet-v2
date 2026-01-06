/**
 * Notification DTOs
 *
 * Data Transfer Objects for the Notification bounded context.
 * Used to transfer notification data between layers.
 */

import type { NotificationChannelType } from '@/domain/notification/value-objects/notification-channel'
import type { NotificationStatusType } from '@/domain/notification/value-objects/notification-status'
import type { NotificationPriorityType } from '@/domain/notification/value-objects/notification-priority'

/**
 * Full notification details for single notification views
 */
export interface NotificationDTO {
  id: string
  userId: string
  channel: NotificationChannelType
  status: NotificationStatusType
  priority: NotificationPriorityType
  templateId: string
  subject: string | null
  recipientDestination: string // Masked for privacy
  recipientDisplayName: string | null
  variables: Record<string, unknown>
  attemptCount: number
  lastError: string | null
  providerMessageId: string | null
  scheduledFor: string | null
  expiresAt: string | null
  nextRetryAt: string | null
  sentAt: string | null
  deliveredAt: string | null
  sourceEventId: string | null
  correlationId: string | null
  isDelivered: boolean
  isFailed: boolean
  isExpired: boolean
  canRetry: boolean
  isRead: boolean
  readAt: string | null
  createdAt: string
  updatedAt: string
}

/**
 * Summary notification for list views
 */
export interface NotificationSummaryDTO {
  id: string
  userId: string
  channel: NotificationChannelType
  status: NotificationStatusType
  priority: NotificationPriorityType
  templateId: string
  subject: string | null
  attemptCount: number
  isDelivered: boolean
  isFailed: boolean
  isRead: boolean
  readAt: string | null
  createdAt: string
}

/**
 * Notification statistics
 */
export interface NotificationStatsDTO {
  total: number
  pending: number
  queued: number
  sent: number
  delivered: number
  failed: number
  cancelled: number
  byChannel: Record<NotificationChannelType, number>
  byPriority: Record<NotificationPriorityType, number>
  deliveryRate: number // percentage
  averageAttempts: number
}

/**
 * Paginated result for notification lists
 */
export interface PaginatedNotificationsDTO {
  notifications: NotificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Recipient information for display
 */
export interface RecipientDTO {
  userId: string
  channel: NotificationChannelType
  destination: string // Masked
  displayName: string | null
}
