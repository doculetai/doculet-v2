/**
 * Notification Mappers
 *
 * Maps Notification aggregates to DTOs for application layer responses.
 */

import { Notification } from '@/domain/notification/aggregates/notification'
import type {
  NotificationDTO,
  NotificationSummaryDTO,
  RecipientDTO,
} from '../dto/notification-dto'

/**
 * Map a Notification aggregate to full NotificationDTO
 */
export function mapNotificationToDTO(notification: Notification): NotificationDTO {
  return {
    id: notification.id.value,
    userId: notification.userId,
    channel: notification.channel.value,
    status: notification.status.value,
    priority: notification.priority.value,
    templateId: notification.templateId.value,
    subject: notification.subject,
    recipientDestination: notification.recipient.maskedDestination,
    recipientDisplayName: notification.recipient.displayName,
    variables: notification.variables.toObject(),
    attemptCount: notification.attemptCount,
    lastError: notification.lastError,
    providerMessageId: notification.providerMessageId,
    scheduledFor: notification.scheduledFor?.toISOString() ?? null,
    expiresAt: notification.expiresAt?.toISOString() ?? null,
    nextRetryAt: notification.nextRetryAt?.toISOString() ?? null,
    sentAt: notification.sentAt?.toISOString() ?? null,
    deliveredAt: notification.deliveredAt?.toISOString() ?? null,
    sourceEventId: notification.sourceEventId,
    correlationId: notification.correlationId,
    isDelivered: notification.isDelivered,
    isFailed: notification.status.isFailed(),
    isExpired: notification.isExpired,
    canRetry: notification.canRetry,
    isRead: notification.isRead,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.auditInfo.createdAt.toISOString(),
    updatedAt: notification.auditInfo.updatedAt.toISOString(),
  }
}

/**
 * Map a Notification aggregate to summary DTO for list views
 */
export function mapNotificationToSummary(notification: Notification): NotificationSummaryDTO {
  return {
    id: notification.id.value,
    userId: notification.userId,
    channel: notification.channel.value,
    status: notification.status.value,
    priority: notification.priority.value,
    templateId: notification.templateId.value,
    subject: notification.subject,
    attemptCount: notification.attemptCount,
    isDelivered: notification.isDelivered,
    isFailed: notification.status.isFailed(),
    isRead: notification.isRead,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.auditInfo.createdAt.toISOString(),
  }
}

/**
 * Map recipient to RecipientDTO
 */
export function mapRecipientToDTO(notification: Notification): RecipientDTO {
  return {
    userId: notification.recipient.userId,
    channel: notification.channel.value,
    destination: notification.recipient.maskedDestination,
    displayName: notification.recipient.displayName,
  }
}

/**
 * Map array of notifications to summary DTOs
 */
export function mapNotificationsToSummaries(notifications: Notification[]): NotificationSummaryDTO[] {
  return notifications.map(mapNotificationToSummary)
}
