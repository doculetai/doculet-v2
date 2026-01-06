/**
 * Notification Mapper
 *
 * Maps between Notification aggregate and Supabase notifications table.
 */

import { Notification } from '@/domain/notification/aggregates/notification'
import { NotificationId } from '@/domain/notification/value-objects/notification-id'
import { NotificationChannel } from '@/domain/notification/value-objects/notification-channel'
import { NotificationStatus } from '@/domain/notification/value-objects/notification-status'
import { NotificationPriority } from '@/domain/notification/value-objects/notification-priority'
import { TemplateId } from '@/domain/notification/value-objects/template-id'
import { TemplateVariables, type TemplateVariablesData } from '@/domain/notification/value-objects/template-variables'
import { NotificationRecipient } from '@/domain/notification/entities/notification-recipient'
import { EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'

// ============================================================================
// Persistence Data Interface
// ============================================================================

/**
 * Database row structure for notifications table
 * Based on the actual migration schema
 */
export interface NotificationPersistenceData {
  id: string
  user_id: string

  // Notification type (channel)
  notification_type: string // 'email' | 'sms' | 'in_app' | 'push'

  // Template and category
  template_id: string | null
  category: string // 'verification' | 'document' | 'payment' | 'sponsorship' | 'application' | 'security' | 'marketing' | 'system'

  // Content
  subject: string | null
  title: string
  body: string
  html_body: string | null

  // Recipient (for email/sms)
  recipient_email: string | null
  recipient_phone: string | null

  // Status
  status: string
  priority: string

  // Delivery tracking
  sent_at: string | null
  delivered_at: string | null
  failed_at: string | null
  failure_reason: string | null
  retry_count: number
  next_retry_at: string | null

  // Read tracking (for in_app)
  read: boolean
  read_at: string | null

  // Provider info
  provider: string | null
  provider_message_id: string | null

  // Action link
  action_url: string | null
  action_label: string | null

  // Metadata
  metadata: Record<string, unknown>

  // Aggregate metadata
  version: number
  created_at: string
  updated_at: string
}

// ============================================================================
// Notification Mapper
// ============================================================================

export class NotificationMapper {
  /**
   * Convert database row to domain aggregate
   */
  static toDomain(row: NotificationPersistenceData): Notification | null {
    try {
      const id = NotificationId.fromTrusted(row.id)

      // notification_type maps to channel
      const channelResult = NotificationChannel.fromString(row.notification_type)
      if (!Result.isOk(channelResult)) {
        console.error('Failed to parse channel:', channelResult.error.message)
        return null
      }

      const statusResult = NotificationStatus.fromString(row.status)
      if (!Result.isOk(statusResult)) {
        console.error('Failed to parse status:', statusResult.error.message)
        return null
      }

      const priorityResult = NotificationPriority.fromString(row.priority)
      if (!Result.isOk(priorityResult)) {
        console.error('Failed to parse priority:', priorityResult.error.message)
        return null
      }

      // Template ID is optional in schema
      const templateId = row.template_id ?? `${row.category}_notification`
      const templateIdResult = TemplateId.create(templateId)
      if (!Result.isOk(templateIdResult)) {
        console.error('Failed to parse template ID:', templateIdResult.error.message)
        return null
      }

      // Use metadata for variables, defaulting to empty object
      const variables = TemplateVariables.fromObject(row.metadata as TemplateVariablesData)

      // Reconstitute the channel first for recipient creation
      const recipientChannel = channelResult.value

      // Get recipient destination based on channel
      const destination = row.recipient_email ?? row.recipient_phone ?? row.user_id

      // Create NotificationRecipient using reconstitute for DB data
      const recipientResult = NotificationRecipient.reconstitute({
        id: EntityId.generate(), // DB doesn't store recipient entity ID separately
        userId: row.user_id,
        channel: recipientChannel,
        destination,
        displayName: undefined,
      })

      if (!Result.isOk(recipientResult)) {
        console.error('Failed to reconstitute NotificationRecipient:', recipientResult.error.message)
        return null
      }

      const notificationResult = Notification.reconstitute({
        id,
        userId: row.user_id,
        recipient: recipientResult.value,
        channel: channelResult.value,
        status: statusResult.value,
        priority: priorityResult.value,
        templateId: templateIdResult.value,
        variables,
        subject: row.subject,
        scheduledFor: null,
        expiresAt: null,
        attemptCount: row.retry_count,
        lastAttemptAt: row.failed_at ? new Date(row.failed_at) : null,
        nextRetryAt: row.next_retry_at ? new Date(row.next_retry_at) : null,
        lastError: row.failure_reason,
        providerMessageId: row.provider_message_id,
        sentAt: row.sent_at ? new Date(row.sent_at) : null,
        deliveredAt: row.delivered_at ? new Date(row.delivered_at) : null,
        isRead: row.read,
        readAt: row.read_at ? new Date(row.read_at) : null,
        sourceEventId: null,
        correlationId: null,
        auditInfo: {
          createdAt: new Date(row.created_at),
          createdBy: undefined,
          updatedAt: new Date(row.updated_at),
          updatedBy: undefined,
        },
        version: row.version,
      })

      if (!Result.isOk(notificationResult)) {
        console.error('Failed to reconstitute Notification:', notificationResult.error.message)
        return null
      }

      return notificationResult.value
    } catch (error) {
      console.error('Failed to reconstitute Notification:', error)
      return null
    }
  }

  /**
   * Convert domain aggregate to database row for insert
   */
  static toInsert(
    notification: Notification
  ): Omit<NotificationPersistenceData, 'created_at' | 'updated_at'> {
    // Extract title and body from variables or use defaults
    const variables = notification.variables.toObject()
    const title = (variables.title as string) ?? 'Notification'
    const body = (variables.body as string) ?? (variables.message as string) ?? ''

    return {
      id: notification.id.value,
      user_id: notification.userId,
      notification_type: notification.channel.value,
      template_id: notification.templateId.value,
      category: this.getCategoryFromTemplateId(notification.templateId.value),
      subject: notification.subject ?? null,
      title,
      body,
      html_body: null,
      recipient_email: notification.channel.isEmail() ? notification.recipient.destination : null,
      recipient_phone: notification.channel.isSms() ? notification.recipient.destination : null,
      status: notification.status.value,
      priority: notification.priority.value,
      sent_at: notification.sentAt?.toISOString() ?? null,
      delivered_at: notification.deliveredAt?.toISOString() ?? null,
      failed_at: notification.lastAttemptAt?.toISOString() ?? null,
      failure_reason: notification.lastError ?? null,
      retry_count: notification.attemptCount,
      next_retry_at: notification.nextRetryAt?.toISOString() ?? null,
      read: notification.isRead,
      read_at: notification.readAt?.toISOString() ?? null,
      provider: null,
      provider_message_id: notification.providerMessageId ?? null,
      action_url: (variables.actionUrl as string) ?? null,
      action_label: (variables.actionLabel as string) ?? null,
      metadata: variables,
      version: notification.version,
    }
  }

  /**
   * Convert domain aggregate to partial database row for update
   */
  static toUpdate(notification: Notification): Partial<NotificationPersistenceData> {
    return {
      status: notification.status.value,
      retry_count: notification.attemptCount,
      failed_at: notification.lastAttemptAt?.toISOString() ?? null,
      failure_reason: notification.lastError ?? null,
      next_retry_at: notification.nextRetryAt?.toISOString() ?? null,
      provider_message_id: notification.providerMessageId ?? null,
      sent_at: notification.sentAt?.toISOString() ?? null,
      delivered_at: notification.deliveredAt?.toISOString() ?? null,
      read: notification.isRead,
      read_at: notification.readAt?.toISOString() ?? null,
      version: notification.version + 1,
      updated_at: new Date().toISOString(),
    }
  }

  /**
   * Get category from template ID
   */
  private static getCategoryFromTemplateId(templateId: string): string {
    if (templateId.includes('verification')) return 'verification'
    if (templateId.includes('document')) return 'document'
    if (templateId.includes('payment')) return 'payment'
    if (templateId.includes('sponsorship')) return 'sponsorship'
    if (templateId.includes('application')) return 'application'
    if (templateId.includes('security')) return 'security'
    if (templateId.includes('marketing')) return 'marketing'
    if (templateId.includes('welcome')) return 'system'
    return 'system'
  }
}
