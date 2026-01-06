/**
 * User Domain Events
 */

export {
  UserRegisteredEvent,
  UserEmailVerifiedEvent,
  UserOnboardingCompletedEvent,
  UserProfileUpdatedEvent,
  UserRoleChangedEvent,
  UserStatusChangedEvent,
  UserSuspendedEvent,
  UserReactivatedEvent,
  UserDeactivatedEvent,
  UserDeletedEvent,
  UserLoggedInEvent,
  UserLoggedOutEvent,
  User2FAEnabledEvent,
  User2FADisabledEvent,
} from './user-events'

// Onboarding Events
export {
  OnboardingStepCompletedEvent,
  OnboardingCompletedEvent,
  OnboardingStepResetEvent,
  OnboardingResetEvent,
  OnboardingStepSkippedEvent,
  OnboardingReminderSentEvent,
} from './onboarding-events'

// Settings Events
export {
  SettingsUpdatedEvent,
  ThemePreferenceChangedEvent,
  NotificationPreferencesChangedEvent,
  PrivacySettingsChangedEvent,
  ProfileVisibilityChangedEvent,
  UserBlockedEvent,
  UserUnblockedEvent,
  LocaleChangedEvent,
  TimezoneChangedEvent,
  DataRetentionChangedEvent,
  DataSharingChangedEvent,
} from './settings-events'
