/**
 * User Repositories
 */

export {
  type IUserRepository,
  type UserFilterOptions,
  type UserSortOptions,
  type PaginatedUsers,
  // Re-export error classes for backward compatibility
  UserNotFoundError,
  UserPersistenceError,
} from './user-repository'

export {
  type IUserSettingsRepository,
  type UserSettingsRecord,
  type UpdateUserSettingsData,
  type NotificationChannelPreferences,
  type NotificationCategoryPreferences,
  type PrivacySettingsRecord,
  DEFAULT_PRIVACY_SETTINGS,
  DEFAULT_CHANNEL_PREFERENCES,
  DEFAULT_NOTIFICATION_PREFERENCES,
} from './user-settings-repository'
