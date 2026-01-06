/**
 * User Value Objects
 */

// Re-export from shared kernel for backwards compatibility
export { UserId } from '@/domain/shared/value-objects/user-id'
export { Email } from './email'
export { PhoneNumber } from './phone-number'
export { UserRole, USER_ROLES, type UserRoleType } from './user-role'
export { ProfileStatus, PROFILE_STATUSES, type ProfileStatusType } from './profile-status'

// Settings Value Objects
export {
  OnboardingStatus,
  type OnboardingStatusState,
  type OnboardingStepRecord,
  type OnboardingStep,
  type StudentOnboardingStep,
  type SponsorOnboardingStep,
  type UniversityOnboardingStep,
  type AdminOnboardingStep,
  STUDENT_ONBOARDING_STEPS,
  SPONSOR_ONBOARDING_STEPS,
  UNIVERSITY_ONBOARDING_STEPS,
  ADMIN_ONBOARDING_STEPS,
  getOnboardingStepsForRole,
} from './onboarding-status'

export {
  NotificationPreferences,
  type NotificationPreferencesState,
  type ChannelPreference,
  type EventPreference,
  type CategoryPreference,
  type NotificationChannelType,
  type NotificationEventCategory,
  type NotificationEventType,
  NOTIFICATION_CHANNELS,
  NOTIFICATION_EVENT_CATEGORIES,
  NOTIFICATION_EVENTS,
} from './notification-preferences'

export {
  PrivacySettings,
  type PrivacySettingsState,
  type ProfileFieldVisibility,
  type ActivityVisibility,
  type DataSharingSettings,
  type DataRetentionSettings,
  type VisibilityLevel,
  type DataRetentionPeriod,
  VISIBILITY_LEVELS,
  DATA_RETENTION_PERIODS,
} from './privacy-settings'

export {
  ThemePreference,
  type ThemeOption,
  THEME_OPTIONS,
} from './theme-preference'
