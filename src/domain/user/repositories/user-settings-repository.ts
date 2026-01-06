/**
 * User Settings Repository Interface
 *
 * Domain interface for managing user preferences and settings.
 */

import type { Result } from '@/domain/shared/types'
import type { DatabaseError } from '@/domain/shared/errors'

/**
 * Notification Channel Preferences
 */
export interface NotificationChannelPreferences {
  readonly email: boolean
  readonly sms: boolean
  readonly push: boolean
  readonly inApp: boolean
}

/**
 * Notification Category Preferences
 */
export interface NotificationCategoryPreferences {
  readonly security: NotificationChannelPreferences
  readonly verification: NotificationChannelPreferences
  readonly payments: NotificationChannelPreferences
  readonly documents: NotificationChannelPreferences
  readonly marketing: NotificationChannelPreferences
  readonly system: NotificationChannelPreferences
}

/**
 * Privacy Settings Record (persistence representation)
 */
export interface PrivacySettingsRecord {
  readonly profileVisible: boolean
  readonly showInSearch: boolean
  readonly allowSponsorContact: boolean
}

/**
 * User Settings Record (persistence representation)
 */
export interface UserSettingsRecord {
  readonly id: string
  readonly userId: string
  readonly notificationPreferences: NotificationCategoryPreferences
  readonly privacySettings: PrivacySettingsRecord
  readonly theme: 'light' | 'dark' | 'system'
  readonly language: string
  readonly timezone: string
  readonly onboardingCompleted: boolean
  readonly onboardingCompletedAt: Date | null
  readonly onboardingSkipped: boolean
  readonly completedOnboardingSteps: string[]
  readonly createdAt: Date
  readonly updatedAt: Date
}

/**
 * User Settings Update Data
 */
export interface UpdateUserSettingsData {
  readonly notificationPreferences?: Partial<NotificationCategoryPreferences>
  readonly privacySettings?: Partial<PrivacySettingsRecord>
  readonly theme?: 'light' | 'dark' | 'system'
  readonly language?: string
  readonly timezone?: string
  readonly onboardingCompleted?: boolean
  readonly onboardingSkipped?: boolean
  readonly completedOnboardingSteps?: string[]
}

/**
 * User Settings Repository Interface
 *
 * Manages user preferences and settings.
 */
export interface IUserSettingsRepository {
  /**
   * Find settings by user ID
   */
  findByUserId(userId: string): Promise<UserSettingsRecord | null>

  /**
   * Get or create settings for a user
   */
  getOrCreate(userId: string): Promise<Result<UserSettingsRecord, DatabaseError>>

  /**
   * Update user settings
   */
  update(
    userId: string,
    data: UpdateUserSettingsData
  ): Promise<Result<UserSettingsRecord, DatabaseError>>

  /**
   * Mark an onboarding step as completed
   */
  completeOnboardingStep(
    userId: string,
    step: string
  ): Promise<Result<void, DatabaseError>>

  /**
   * Get notification preferences for a user
   */
  getNotificationPreferences(
    userId: string
  ): Promise<NotificationCategoryPreferences>
}

/**
 * Default Privacy Settings Record
 */
export const DEFAULT_PRIVACY_SETTINGS: PrivacySettingsRecord = {
  profileVisible: true,
  showInSearch: true,
  allowSponsorContact: true,
}

/**
 * Default Notification Channel Preferences
 */
export const DEFAULT_CHANNEL_PREFERENCES: NotificationChannelPreferences = {
  email: true,
  sms: false,
  push: true,
  inApp: true,
}

/**
 * Default Notification Category Preferences
 */
export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationCategoryPreferences = {
  security: { ...DEFAULT_CHANNEL_PREFERENCES, sms: true }, // Security always includes SMS
  verification: DEFAULT_CHANNEL_PREFERENCES,
  payments: DEFAULT_CHANNEL_PREFERENCES,
  documents: DEFAULT_CHANNEL_PREFERENCES,
  marketing: { ...DEFAULT_CHANNEL_PREFERENCES, email: true, push: false },
  system: DEFAULT_CHANNEL_PREFERENCES,
}
