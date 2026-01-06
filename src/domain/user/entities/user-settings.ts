/**
 * UserSettings Entity
 *
 * Combines all user preferences and settings into a single entity.
 * Manages theme, notifications, privacy, and onboarding progress.
 */

import { Entity, EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { UserId } from '@/domain/shared/value-objects/user-id'
import {
  OnboardingStatus,
  type OnboardingStatusState,
  type OnboardingStep,
} from '../value-objects/onboarding-status'
import {
  NotificationPreferences,
  type NotificationPreferencesState,
} from '../value-objects/notification-preferences'
import {
  PrivacySettings,
  type PrivacySettingsState,
} from '../value-objects/privacy-settings'
import { ThemePreference, type ThemeOption } from '../value-objects/theme-preference'
import type { UserRoleType } from '../value-objects/user-role'

/**
 * User settings state for persistence
 */
export interface UserSettingsState {
  readonly id: string
  readonly userId: string
  readonly theme: ThemeOption
  readonly onboarding: OnboardingStatusState
  readonly notifications: NotificationPreferencesState
  readonly privacy: PrivacySettingsState
  readonly locale: string
  readonly timezone: string
  readonly createdAt: Date
  readonly updatedAt: Date
}

/**
 * Props for creating user settings
 */
interface CreateUserSettingsProps {
  userId: UserId
  role: UserRoleType
  locale?: string
  timezone?: string
}

/**
 * UserSettings Entity
 */
export class UserSettings extends Entity<EntityId> {
  private readonly _userId: UserId
  private _theme: ThemePreference
  private _onboarding: OnboardingStatus
  private _notifications: NotificationPreferences
  private _privacy: PrivacySettings
  private _locale: string
  private _timezone: string
  private readonly _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: EntityId,
    userId: UserId,
    theme: ThemePreference,
    onboarding: OnboardingStatus,
    notifications: NotificationPreferences,
    privacy: PrivacySettings,
    locale: string,
    timezone: string,
    createdAt: Date,
    updatedAt: Date
  ) {
    super(id)
    this._userId = userId
    this._theme = theme
    this._onboarding = onboarding
    this._notifications = notifications
    this._privacy = privacy
    this._locale = locale
    this._timezone = timezone
    this._createdAt = createdAt
    this._updatedAt = updatedAt
  }

  // ============ Getters ============

  get userId(): UserId {
    return this._userId
  }

  get theme(): ThemePreference {
    return this._theme
  }

  get onboarding(): OnboardingStatus {
    return this._onboarding
  }

  get notifications(): NotificationPreferences {
    return this._notifications
  }

  get privacy(): PrivacySettings {
    return this._privacy
  }

  get locale(): string {
    return this._locale
  }

  get timezone(): string {
    return this._timezone
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  get isOnboardingComplete(): boolean {
    return this._onboarding.isComplete
  }

  get onboardingProgress(): number {
    return this._onboarding.progressPercentage
  }

  // ============ Factory Methods ============

  /**
   * Create new user settings with defaults
   */
  static create(
    props: CreateUserSettingsProps
  ): Result<UserSettings, ValidationError> {
    const onboardingResult = OnboardingStatus.create(props.role)
    if (!Result.isOk(onboardingResult)) {
      return Result.fail(onboardingResult.error)
    }

    const now = new Date()
    const settings = new UserSettings(
      EntityId.generate(),
      props.userId,
      ThemePreference.default(),
      onboardingResult.value,
      NotificationPreferences.createDefault(),
      PrivacySettings.createDefault(),
      props.locale ?? 'en-US',
      props.timezone ?? 'Africa/Lagos',
      now,
      now
    )

    return Result.ok(settings)
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(
    state: UserSettingsState
  ): Result<UserSettings, ValidationError> {
    const userIdResult = UserId.create(state.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(userIdResult.error)
    }

    const themeResult = ThemePreference.create(state.theme)
    if (!Result.isOk(themeResult)) {
      return Result.fail(themeResult.error)
    }

    const onboardingResult = OnboardingStatus.fromState(state.onboarding)
    if (!Result.isOk(onboardingResult)) {
      return Result.fail(onboardingResult.error)
    }

    const notificationsResult = NotificationPreferences.fromState(state.notifications)
    if (!Result.isOk(notificationsResult)) {
      return Result.fail(notificationsResult.error)
    }

    const privacyResult = PrivacySettings.fromState(state.privacy)
    if (!Result.isOk(privacyResult)) {
      return Result.fail(privacyResult.error)
    }

    return Result.ok(
      new UserSettings(
        EntityId.fromString(state.id),
        userIdResult.value,
        themeResult.value,
        onboardingResult.value,
        notificationsResult.value,
        privacyResult.value,
        state.locale,
        state.timezone,
        state.createdAt,
        state.updatedAt
      )
    )
  }

  // ============ Commands ============

  /**
   * Update theme preference
   */
  setTheme(theme: ThemePreference): Result<void, ValidationError> {
    this._theme = theme
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Update theme by string value
   */
  setThemeByValue(value: string): Result<void, ValidationError> {
    const themeResult = ThemePreference.create(value)
    if (!Result.isOk(themeResult)) {
      return Result.fail(themeResult.error)
    }

    this._theme = themeResult.value
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Complete an onboarding step
   */
  completeOnboardingStep(
    step: OnboardingStep,
    metadata?: Record<string, unknown>
  ): Result<void, ValidationError> {
    const result = this._onboarding.completeStep(step, metadata)
    if (!Result.isOk(result)) {
      return Result.fail(result.error)
    }

    this._onboarding = result.value
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Reset an onboarding step (admin action)
   */
  resetOnboardingStep(step: OnboardingStep): Result<void, ValidationError> {
    const result = this._onboarding.resetStep(step)
    if (!Result.isOk(result)) {
      return Result.fail(result.error)
    }

    this._onboarding = result.value
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Reset all onboarding progress
   */
  resetOnboarding(): void {
    this._onboarding = this._onboarding.reset()
    this.touch()
  }

  /**
   * Update notification preferences
   */
  updateNotifications(
    updater: (
      prefs: NotificationPreferences
    ) => Result<NotificationPreferences, ValidationError>
  ): Result<void, ValidationError> {
    const result = updater(this._notifications)
    if (!Result.isOk(result)) {
      return Result.fail(result.error)
    }

    this._notifications = result.value
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Replace notification preferences
   */
  setNotifications(
    notifications: NotificationPreferences
  ): Result<void, ValidationError> {
    this._notifications = notifications
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Update privacy settings
   */
  updatePrivacy(
    updater: (
      settings: PrivacySettings
    ) => Result<PrivacySettings, ValidationError>
  ): Result<void, ValidationError> {
    const result = updater(this._privacy)
    if (!Result.isOk(result)) {
      return Result.fail(result.error)
    }

    this._privacy = result.value
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Replace privacy settings
   */
  setPrivacy(privacy: PrivacySettings): Result<void, ValidationError> {
    this._privacy = privacy
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Update locale
   */
  setLocale(locale: string): Result<void, ValidationError> {
    if (!locale || typeof locale !== 'string') {
      return Result.fail(new ValidationError('Locale is required', 'locale'))
    }

    // Basic locale format validation (e.g., en-US, pt-BR, fr-FR)
    const localeRegex = /^[a-z]{2}(-[A-Z]{2})?$/
    if (!localeRegex.test(locale)) {
      return Result.fail(
        new ValidationError('Invalid locale format. Use format like en-US', 'locale')
      )
    }

    this._locale = locale
    this.touch()
    return Result.ok(undefined)
  }

  /**
   * Update timezone
   */
  setTimezone(timezone: string): Result<void, ValidationError> {
    if (!timezone || typeof timezone !== 'string') {
      return Result.fail(new ValidationError('Timezone is required', 'timezone'))
    }

    // Basic validation - IANA timezone format
    // In production, you'd validate against a full IANA timezone database
    if (!timezone.includes('/')) {
      return Result.fail(
        new ValidationError(
          'Invalid timezone format. Use IANA format like Africa/Lagos',
          'timezone'
        )
      )
    }

    this._timezone = timezone
    this.touch()
    return Result.ok(undefined)
  }

  // ============ Private Methods ============

  private touch(): void {
    this._updatedAt = new Date()
  }

  // ============ Serialization ============

  toState(): UserSettingsState {
    return {
      id: this._id.value,
      userId: this._userId.value,
      theme: this._theme.value,
      onboarding: this._onboarding.toState(),
      notifications: this._notifications.toState(),
      privacy: this._privacy.toState(),
      locale: this._locale,
      timezone: this._timezone,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
    }
  }

  toJSON(): UserSettingsState {
    return this.toState()
  }
}
