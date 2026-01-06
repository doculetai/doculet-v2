/**
 * Notification Preference Checker Domain Service
 *
 * Interface for checking user notification preferences before sending.
 * Implementation will be in infrastructure layer.
 */

import { Result } from '@/domain/shared/types'
import { GenericDomainError } from '@/domain/shared/errors'
import type { NotificationChannelType } from '../value-objects/notification-channel'
import type { NotificationPriorityType } from '../value-objects/notification-priority'

export interface UserNotificationPreferences {
  userId: string
  enabledChannels: NotificationChannelType[]
  quietHoursStart?: string // HH:mm format
  quietHoursEnd?: string   // HH:mm format
  quietHoursTimezone?: string
  mutedTemplates: string[]
  emailVerified: boolean
  phoneVerified: boolean
  pushEnabled: boolean
}

export interface PreferenceCheckResult {
  canSend: boolean
  reason?: string
  suggestedChannel?: NotificationChannelType
  shouldQueue?: boolean
  queueUntil?: Date
}

export interface INotificationPreferenceChecker {
  /**
   * Get user's notification preferences
   */
  getPreferences(userId: string): Promise<Result<UserNotificationPreferences, GenericDomainError>>

  /**
   * Check if a notification can be sent to a user via a specific channel
   */
  canSend(
    userId: string,
    channel: NotificationChannelType,
    priority: NotificationPriorityType,
    templateId: string
  ): Promise<PreferenceCheckResult>

  /**
   * Check if user is in quiet hours
   * Critical priority notifications bypass quiet hours
   */
  isInQuietHours(userId: string): Promise<boolean>

  /**
   * Get the next available send time (after quiet hours end)
   */
  getNextAvailableSendTime(userId: string): Promise<Date | null>

  /**
   * Check if a channel is verified for the user
   */
  isChannelVerified(userId: string, channel: NotificationChannelType): Promise<boolean>

  /**
   * Get fallback channel if preferred channel is unavailable
   */
  getFallbackChannel(
    userId: string,
    preferredChannel: NotificationChannelType
  ): Promise<NotificationChannelType | null>
}
