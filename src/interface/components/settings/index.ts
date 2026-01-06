/**
 * Settings Components - Barrel Export
 *
 * Central export point for all settings-related components.
 */

export { SettingsSidebar, getDefaultSettingsNavItems } from './SettingsSidebar'
export type { SettingsSidebarProps, SettingsNavItem } from './SettingsSidebar'
export { UserIcon, ShieldIcon, BellIcon, LockIcon, PaletteIcon } from './SettingsSidebar'

export { SettingsSection, SettingsField } from './SettingsSection'
export type { SettingsSectionProps, SettingsFieldProps } from './SettingsSection'

export { ProfileForm } from './ProfileForm'
export type { ProfileFormProps, ProfileData } from './ProfileForm'

export { PasswordChangeForm } from './PasswordChangeForm'
export type { PasswordChangeFormProps } from './PasswordChangeForm'

export { TwoFactorSettings } from './TwoFactorSettings'
export type { TwoFactorSettingsProps } from './TwoFactorSettings'

export { ActiveSessions } from './ActiveSessions'
export type { ActiveSessionsProps, Session } from './ActiveSessions'

export { NotificationPreferences } from './NotificationPreferences'
export type {
  NotificationPreferencesProps,
  NotificationPreference,
  NotificationCategory,
  NotificationChannel,
} from './NotificationPreferences'

export { PrivacySettings } from './PrivacySettings'
export type {
  PrivacySettingsProps,
  PrivacyPreferences,
  ProfileVisibility,
} from './PrivacySettings'

export { ThemeSelector } from './ThemeSelector'
export type { ThemeSelectorProps, Theme } from './ThemeSelector'

export { DataExportButton } from './DataExportButton'
export type { DataExportButtonProps } from './DataExportButton'

export { AccountDeletionButton } from './AccountDeletionButton'
export type { AccountDeletionButtonProps } from './AccountDeletionButton'

export { SettingsLayout } from './SettingsLayout'
export type { SettingsLayoutProps, SettingsRole } from './SettingsLayout'
