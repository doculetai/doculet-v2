/**
 * User Settings Repository
 *
 * Manages user preferences and settings.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'
import { type NotificationPreferences, DEFAULT_NOTIFICATION_PREFERENCES } from '@/infrastructure/notifications/types'

const USER_SETTINGS_TABLE = 'user_settings'

/**
 * Privacy settings
 */
export interface PrivacySettings {
  readonly profileVisible: boolean
  readonly showInSearch: boolean
  readonly allowSponsorContact: boolean
}

/**
 * User settings entity
 */
export interface UserSettingsEntity {
  readonly id: string
  readonly userId: string
  readonly notificationPreferences: NotificationPreferences
  readonly privacySettings: PrivacySettings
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
 * User settings update data
 */
export interface UpdateUserSettingsData {
  readonly notificationPreferences?: Partial<NotificationPreferences>
  readonly privacySettings?: Partial<PrivacySettings>
  readonly theme?: 'light' | 'dark' | 'system'
  readonly language?: string
  readonly timezone?: string
  readonly onboardingCompleted?: boolean
  readonly onboardingSkipped?: boolean
  readonly completedOnboardingSteps?: string[]
}

/**
 * User settings repository interface
 */
export interface IUserSettingsRepository {
  findByUserId(userId: string): Promise<UserSettingsEntity | null>
  getOrCreate(userId: string): Promise<Result<UserSettingsEntity, DatabaseError>>
  update(userId: string, data: UpdateUserSettingsData): Promise<Result<UserSettingsEntity, DatabaseError>>
  completeOnboardingStep(userId: string, step: string): Promise<Result<void, DatabaseError>>
  getNotificationPreferences(userId: string): Promise<NotificationPreferences>
}

/**
 * Default privacy settings
 */
export const DEFAULT_PRIVACY_SETTINGS: PrivacySettings = {
  profileVisible: true,
  showInSearch: true,
  allowSponsorContact: true,
}

/**
 * User settings repository implementation
 */
export class UserSettingsRepository implements IUserSettingsRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Find settings by user ID
   */
  async findByUserId(userId: string): Promise<UserSettingsEntity | null> {
    const { data, error } = await this.client
      .from(USER_SETTINGS_TABLE)
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      if (error && error.code !== 'PGRST116') {
        console.error('[UserSettingsRepository] findByUserId error:', error)
      }
      return null
    }

    return this.mapToEntity(data)
  }

  /**
   * Get or create settings for a user
   */
  async getOrCreate(userId: string): Promise<Result<UserSettingsEntity, DatabaseError>> {
    // Try to find existing
    const existing = await this.findByUserId(userId)
    if (existing) {
      return Result.ok(existing)
    }

    // Create new with defaults
    try {
      const { data, error } = await this.client
        .from(USER_SETTINGS_TABLE)
        .insert({
          user_id: userId,
          notification_preferences: DEFAULT_NOTIFICATION_PREFERENCES,
          privacy_settings: {
            profile_visible: true,
            show_in_search: true,
            allow_sponsor_contact: true,
          },
        })
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to create settings: ${error.message}`, error))
      }

      return Result.ok(this.mapToEntity(data))
    } catch (error) {
      console.error('[UserSettingsRepository] getOrCreate error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to create settings',
          error
        )
      )
    }
  }

  /**
   * Update user settings
   */
  async update(
    userId: string,
    data: UpdateUserSettingsData
  ): Promise<Result<UserSettingsEntity, DatabaseError>> {
    try {
      // Get existing to merge
      const existing = await this.findByUserId(userId)
      if (!existing) {
        const createResult = await this.getOrCreate(userId)
        if (!Result.isOk(createResult)) {
          return createResult
        }
      }

      const updateData: Record<string, unknown> = {}

      if (data.notificationPreferences) {
        updateData.notification_preferences = {
          ...existing?.notificationPreferences ?? DEFAULT_NOTIFICATION_PREFERENCES,
          ...data.notificationPreferences,
        }
      }

      if (data.privacySettings) {
        updateData.privacy_settings = {
          profile_visible: data.privacySettings.profileVisible ?? existing?.privacySettings.profileVisible ?? true,
          show_in_search: data.privacySettings.showInSearch ?? existing?.privacySettings.showInSearch ?? true,
          allow_sponsor_contact: data.privacySettings.allowSponsorContact ?? existing?.privacySettings.allowSponsorContact ?? true,
        }
      }

      if (data.theme !== undefined) updateData.theme = data.theme
      if (data.language !== undefined) updateData.language = data.language
      if (data.timezone !== undefined) updateData.timezone = data.timezone
      if (data.onboardingCompleted !== undefined) {
        updateData.onboarding_completed = data.onboardingCompleted
        if (data.onboardingCompleted) {
          updateData.onboarding_completed_at = new Date().toISOString()
        }
      }
      if (data.onboardingSkipped !== undefined) updateData.onboarding_skipped = data.onboardingSkipped
      if (data.completedOnboardingSteps !== undefined) updateData.completed_onboarding_steps = data.completedOnboardingSteps

      const { data: updated, error } = await this.client
        .from(USER_SETTINGS_TABLE)
        .update(updateData)
        .eq('user_id', userId)
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to update settings: ${error.message}`, error))
      }

      return Result.ok(this.mapToEntity(updated))
    } catch (error) {
      console.error('[UserSettingsRepository] update error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to update settings',
          error
        )
      )
    }
  }

  /**
   * Mark an onboarding step as completed
   */
  async completeOnboardingStep(userId: string, step: string): Promise<Result<void, DatabaseError>> {
    try {
      const existing = await this.findByUserId(userId)
      const currentSteps = existing?.completedOnboardingSteps ?? []

      if (!currentSteps.includes(step)) {
        const { error } = await this.client
          .from(USER_SETTINGS_TABLE)
          .update({
            completed_onboarding_steps: [...currentSteps, step],
          })
          .eq('user_id', userId)

        if (error) {
          return Result.fail(new DatabaseError(`Failed to complete step: ${error.message}`, error))
        }
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[UserSettingsRepository] completeOnboardingStep error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to complete step',
          error
        )
      )
    }
  }

  /**
   * Get notification preferences for a user
   */
  async getNotificationPreferences(userId: string): Promise<NotificationPreferences> {
    const settings = await this.findByUserId(userId)
    return settings?.notificationPreferences ?? DEFAULT_NOTIFICATION_PREFERENCES
  }

  /**
   * Map database row to entity
   */
  private mapToEntity(row: Record<string, unknown>): UserSettingsEntity {
    const notifPrefs = row.notification_preferences as Record<string, unknown>
    const privacySettings = row.privacy_settings as Record<string, unknown>

    return {
      id: row.id as string,
      userId: row.user_id as string,
      notificationPreferences: notifPrefs as unknown as NotificationPreferences,
      privacySettings: {
        profileVisible: (privacySettings.profile_visible ?? true) as boolean,
        showInSearch: (privacySettings.show_in_search ?? true) as boolean,
        allowSponsorContact: (privacySettings.allow_sponsor_contact ?? true) as boolean,
      },
      theme: (row.theme ?? 'system') as 'light' | 'dark' | 'system',
      language: (row.language ?? 'en') as string,
      timezone: (row.timezone ?? 'Africa/Lagos') as string,
      onboardingCompleted: (row.onboarding_completed ?? false) as boolean,
      onboardingCompletedAt: row.onboarding_completed_at ? new Date(row.onboarding_completed_at as string) : null,
      onboardingSkipped: (row.onboarding_skipped ?? false) as boolean,
      completedOnboardingSteps: (row.completed_onboarding_steps ?? []) as string[],
      createdAt: new Date(row.created_at as string),
      updatedAt: new Date(row.updated_at as string),
    }
  }
}

/**
 * Create a user settings repository instance
 */
export function createUserSettingsRepository(client: SupabaseClient): UserSettingsRepository {
  return new UserSettingsRepository(client)
}
