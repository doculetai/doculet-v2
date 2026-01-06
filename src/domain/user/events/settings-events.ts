/**
 * Settings Domain Events
 *
 * Events emitted when user settings are changed.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { ThemeOption } from '../value-objects/theme-preference'
import type { VisibilityLevel } from '../value-objects/privacy-settings'
import type {
  NotificationChannelType,
  NotificationEventCategory,
} from '../value-objects/notification-preferences'

/**
 * Base props for settings events
 */
interface SettingsEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Settings change value types - union of all possible setting value types
 */
export type SettingsChangeValue =
  | string
  | number
  | boolean
  | readonly string[]
  | ThemeOption
  | VisibilityLevel
  | NotificationChannelType
  | NotificationEventCategory

/**
 * Typed settings changes structure
 */
export interface SettingsChanges {
  readonly [key: string]: SettingsChangeValue | undefined
}

/**
 * Fired when any user settings are updated
 */
export class SettingsUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.updated' as const
  readonly settingsType: 'theme' | 'notifications' | 'privacy' | 'locale' | 'timezone'
  readonly changes: SettingsChanges

  constructor(
    props: SettingsEventProps & {
      settingsType: 'theme' | 'notifications' | 'privacy' | 'locale' | 'timezone'
      changes: SettingsChanges
    }
  ) {
    super(props)
    this.settingsType = props.settingsType
    this.changes = props.changes
  }
}

/**
 * Fired when theme preference changes
 */
export class ThemePreferenceChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.theme_changed' as const
  readonly previousTheme: ThemeOption
  readonly newTheme: ThemeOption

  constructor(
    props: SettingsEventProps & {
      previousTheme: ThemeOption
      newTheme: ThemeOption
    }
  ) {
    super(props)
    this.previousTheme = props.previousTheme
    this.newTheme = props.newTheme
  }
}

/**
 * Notification preference change value types
 */
export type NotificationPreferenceValue =
  | boolean
  | NotificationChannelType
  | NotificationEventCategory
  | 'daily' | 'weekly' | 'never'
  | readonly NotificationChannelType[]

/**
 * Fired when notification preferences change
 */
export class NotificationPreferencesChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.notification_preferences_changed' as const
  readonly changeType:
    | 'global_toggle'
    | 'channel'
    | 'category'
    | 'event_override'
    | 'digest'
  readonly channel?: NotificationChannelType
  readonly category?: NotificationEventCategory
  readonly enabled?: boolean
  readonly previousValue?: NotificationPreferenceValue
  readonly newValue?: NotificationPreferenceValue

  constructor(
    props: SettingsEventProps & {
      changeType:
        | 'global_toggle'
        | 'channel'
        | 'category'
        | 'event_override'
        | 'digest'
      channel?: NotificationChannelType
      category?: NotificationEventCategory
      enabled?: boolean
      previousValue?: NotificationPreferenceValue
      newValue?: NotificationPreferenceValue
    }
  ) {
    super(props)
    this.changeType = props.changeType
    this.channel = props.channel
    this.category = props.category
    this.enabled = props.enabled
    this.previousValue = props.previousValue
    this.newValue = props.newValue
  }
}

/**
 * Privacy setting change value types
 */
export type PrivacySettingValue =
  | boolean
  | VisibilityLevel
  | string
  | readonly string[]

/**
 * Fired when privacy settings change
 */
export class PrivacySettingsChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.privacy_changed' as const
  readonly changeType:
    | 'profile_visibility'
    | 'field_visibility'
    | 'data_sharing'
    | 'data_retention'
    | 'block_list'
  readonly field?: string
  readonly previousValue?: PrivacySettingValue
  readonly newValue?: PrivacySettingValue

  constructor(
    props: SettingsEventProps & {
      changeType:
        | 'profile_visibility'
        | 'field_visibility'
        | 'data_sharing'
        | 'data_retention'
        | 'block_list'
      field?: string
      previousValue?: PrivacySettingValue
      newValue?: PrivacySettingValue
    }
  ) {
    super(props)
    this.changeType = props.changeType
    this.field = props.field
    this.previousValue = props.previousValue
    this.newValue = props.newValue
  }
}

/**
 * Fired when profile visibility changes
 */
export class ProfileVisibilityChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.profile_visibility_changed' as const
  readonly previousVisibility: VisibilityLevel
  readonly newVisibility: VisibilityLevel

  constructor(
    props: SettingsEventProps & {
      previousVisibility: VisibilityLevel
      newVisibility: VisibilityLevel
    }
  ) {
    super(props)
    this.previousVisibility = props.previousVisibility
    this.newVisibility = props.newVisibility
  }
}

/**
 * Fired when a user is blocked
 */
export class UserBlockedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.user_blocked' as const
  readonly blockedUserId: string
  readonly reason?: string

  constructor(
    props: SettingsEventProps & {
      blockedUserId: string
      reason?: string
    }
  ) {
    super(props)
    this.blockedUserId = props.blockedUserId
    this.reason = props.reason
  }
}

/**
 * Fired when a user is unblocked
 */
export class UserUnblockedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.user_unblocked' as const
  readonly unblockedUserId: string

  constructor(
    props: SettingsEventProps & {
      unblockedUserId: string
    }
  ) {
    super(props)
    this.unblockedUserId = props.unblockedUserId
  }
}

/**
 * Fired when locale is changed
 */
export class LocaleChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.locale_changed' as const
  readonly previousLocale: string
  readonly newLocale: string

  constructor(
    props: SettingsEventProps & {
      previousLocale: string
      newLocale: string
    }
  ) {
    super(props)
    this.previousLocale = props.previousLocale
    this.newLocale = props.newLocale
  }
}

/**
 * Fired when timezone is changed
 */
export class TimezoneChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.timezone_changed' as const
  readonly previousTimezone: string
  readonly newTimezone: string

  constructor(
    props: SettingsEventProps & {
      previousTimezone: string
      newTimezone: string
    }
  ) {
    super(props)
    this.previousTimezone = props.previousTimezone
    this.newTimezone = props.newTimezone
  }
}

/**
 * Fired when data retention preferences change
 */
export class DataRetentionChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.data_retention_changed' as const
  readonly dataType: 'documents' | 'activity_logs' | 'messages'
  readonly previousPeriod: string
  readonly newPeriod: string

  constructor(
    props: SettingsEventProps & {
      dataType: 'documents' | 'activity_logs' | 'messages'
      previousPeriod: string
      newPeriod: string
    }
  ) {
    super(props)
    this.dataType = props.dataType
    this.previousPeriod = props.previousPeriod
    this.newPeriod = props.newPeriod
  }
}

/**
 * Fired when data sharing preferences change
 */
export class DataSharingChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.settings.data_sharing_changed' as const
  readonly sharingType: 'analytics' | 'personalization' | 'third_party' | 'export'
  readonly enabled: boolean

  constructor(
    props: SettingsEventProps & {
      sharingType: 'analytics' | 'personalization' | 'third_party' | 'export'
      enabled: boolean
    }
  ) {
    super(props)
    this.sharingType = props.sharingType
    this.enabled = props.enabled
  }
}
