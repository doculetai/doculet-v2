/**
 * Interface Validation Schemas - Barrel Export
 *
 * All form validation schemas for the interface layer.
 * Designed for react-hook-form with zodResolver.
 */

// Settings Schemas
export {
  // Profile
  profileFormSchema,
  type ProfileFormData,
  // Password
  passwordChangeSchema,
  calculatePasswordStrength,
  type PasswordChangeFormData,
  // Notifications
  notificationPreferencesSchema,
  defaultNotificationPreferences,
  type NotificationPreferencesFormData,
  // Privacy
  profileVisibilitySchema,
  privacySettingsSchema,
  defaultPrivacySettings,
  type ProfileVisibility,
  type PrivacySettingsFormData,
  // Appearance
  themeSchema,
  appearanceSettingsSchema,
  defaultAppearanceSettings,
  type Theme,
  type AppearanceSettingsFormData,
  // Data Export
  dataExportRequestSchema,
  type DataExportRequestFormData,
  // Account Deletion
  accountDeletionSchema,
  type AccountDeletionFormData,
  // Avatar Upload
  avatarUploadSchema,
  type AvatarUploadFormData,
  // Options
  timezoneOptions,
  localeOptions,
} from './settings-schemas'

// Onboarding Schemas
export {
  // KYC
  bvnVerificationSchema,
  ninVerificationSchema,
  type BVNVerificationFormData,
  type NINVerificationFormData,
  // Profile Step
  profileStepSchema,
  type ProfileStepFormData,
  // Company
  companyInfoSchema,
  type CompanyInfoFormData,
  // Institution
  institutionInfoSchema,
  type InstitutionInfoFormData,
  // Team
  teamMemberSchema,
  teamSetupSchema,
  type TeamMemberFormData,
  type TeamSetupFormData,
  // First Document
  firstDocumentSchema,
  type FirstDocumentFormData,
  // Step Management
  onboardingStepSchema,
  completeOnboardingStepSchema,
  type OnboardingStep,
  type CompleteOnboardingStepFormData,
  // Step Config
  STUDENT_ONBOARDING_STEPS,
  SPONSOR_ONBOARDING_STEPS,
  UNIVERSITY_ONBOARDING_STEPS,
  ONBOARDING_STEP_LABELS,
  getOnboardingStepsForRole,
  // Nigerian Data
  NIGERIAN_STATES,
  type NigerianState,
} from './onboarding-schemas'
