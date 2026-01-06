/**
 * Settings Form Validation Schemas
 * Zod schemas for profile, security, notifications, privacy, and appearance settings
 * Designed for react-hook-form with zodResolver - validate on blur + submit
 */

import { z } from 'zod'

// ============================================================================
// Shared Validators
// ============================================================================

const phoneSchema = z
  .string()
  .optional()
  .refine(
    (val) => !val || /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(val),
    { message: 'Please enter a valid phone number' }
  )

const timezoneSchema = z.string().min(1, 'Timezone is required').default('Africa/Lagos')

const localeSchema = z.enum(['en', 'fr', 'pt', 'ar'], {
  message: 'Please select a valid language',
}).default('en')

// ============================================================================
// Profile Form Schema
// ============================================================================

export const profileFormSchema = z.object({
  firstName: z
    .string()
    .min(2, 'First name must be at least 2 characters')
    .max(50, 'First name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'First name can only contain letters, spaces, hyphens, and apostrophes'),
  lastName: z
    .string()
    .min(2, 'Last name must be at least 2 characters')
    .max(50, 'Last name must be less than 50 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Last name can only contain letters, spaces, hyphens, and apostrophes'),
  phone: phoneSchema,
  bio: z
    .string()
    .max(500, 'Bio must be less than 500 characters')
    .optional()
    .transform((val) => val?.trim() || undefined),
  timezone: timezoneSchema,
  locale: localeSchema,
})

export type ProfileFormData = z.infer<typeof profileFormSchema>

// ============================================================================
// Password Change Schema
// Strong policy: 8+ chars, uppercase, lowercase, number, special char
// ============================================================================

const strongPasswordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be less than 128 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(
    /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/,
    'Password must contain at least one special character'
  )

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from your current password',
    path: ['newPassword'],
  })

export type PasswordChangeFormData = z.infer<typeof passwordChangeSchema>

// ============================================================================
// Password Strength Calculator
// Returns score 0-4 and feedback
// ============================================================================

export function calculatePasswordStrength(password: string): {
  score: 0 | 1 | 2 | 3 | 4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Strong' | 'Very Strong'
  color: string
  feedback: string[]
} {
  const feedback: string[] = []
  let score = 0

  if (password.length >= 8) score++
  else feedback.push('Use at least 8 characters')

  if (/[A-Z]/.test(password)) score++
  else feedback.push('Add an uppercase letter')

  if (/[a-z]/.test(password)) score++
  else feedback.push('Add a lowercase letter')

  if (/[0-9]/.test(password)) score++
  else feedback.push('Add a number')

  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) score++
  else feedback.push('Add a special character')

  // Bonus for length
  if (password.length >= 12) score = Math.min(score + 1, 5)
  if (password.length >= 16) score = Math.min(score + 1, 5)

  // Normalize to 0-4
  const normalizedScore = Math.min(Math.floor((score / 5) * 4), 4) as 0 | 1 | 2 | 3 | 4

  const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'] as const
  const colors = [
    'bg-error', // Very Weak - Red
    'bg-orange-500', // Weak - Orange
    'bg-warning', // Fair - Yellow
    'bg-brand-primary', // Strong - Brand green
    'bg-success', // Very Strong - Success green
  ] as const

  return {
    score: normalizedScore,
    label: labels[normalizedScore],
    color: colors[normalizedScore] as string,
    feedback,
  }
}

// ============================================================================
// Notification Preferences Schema
// ============================================================================

const digestFrequencySchema = z.enum(['instant', 'daily', 'weekly'], {
  message: 'Please select a valid frequency',
})

const channelPreferenceSchema = z.object({
  enabled: z.boolean().default(true),
})

const emailPreferenceSchema = z.object({
  enabled: z.boolean().default(true),
  digest: digestFrequencySchema.default('instant'),
})

const categoryPreferencesSchema = z.object({
  email: z.boolean().default(true),
  push: z.boolean().default(true),
  inApp: z.boolean().default(true),
})

export const notificationPreferencesSchema = z.object({
  email: emailPreferenceSchema,
  sms: channelPreferenceSchema,
  push: channelPreferenceSchema,
  inApp: channelPreferenceSchema,
  categories: z.object({
    documents: categoryPreferencesSchema.optional(),
    verifications: categoryPreferencesSchema.optional(),
    payments: categoryPreferencesSchema.optional(),
    security: categoryPreferencesSchema.optional(),
    marketing: categoryPreferencesSchema.optional(),
  }).optional(),
})

export type NotificationPreferencesFormData = z.infer<typeof notificationPreferencesSchema>

// Default notification preferences
export const defaultNotificationPreferences: NotificationPreferencesFormData = {
  email: { enabled: true, digest: 'instant' },
  sms: { enabled: false },
  push: { enabled: true },
  inApp: { enabled: true },
  categories: {
    documents: { email: true, push: true, inApp: true },
    verifications: { email: true, push: true, inApp: true },
    payments: { email: true, push: true, inApp: true },
    security: { email: true, push: true, inApp: true },
    marketing: { email: false, push: false, inApp: false },
  },
}

// ============================================================================
// Privacy Settings Schema
// ============================================================================

export const profileVisibilitySchema = z.enum(['public', 'connections', 'private'], {
  message: 'Please select a visibility option',
})

export type ProfileVisibility = z.infer<typeof profileVisibilitySchema>

export const privacySettingsSchema = z.object({
  profileVisibility: profileVisibilitySchema.default('private'),
  showEmail: z.boolean().default(false),
  showPhone: z.boolean().default(false),
  allowAnalytics: z.boolean().default(true),
  allowPersonalization: z.boolean().default(true),
})

export type PrivacySettingsFormData = z.infer<typeof privacySettingsSchema>

// Default privacy settings
export const defaultPrivacySettings: PrivacySettingsFormData = {
  profileVisibility: 'private',
  showEmail: false,
  showPhone: false,
  allowAnalytics: true,
  allowPersonalization: true,
}

// ============================================================================
// Appearance Settings Schema
// ============================================================================

export const themeSchema = z.enum(['light', 'dark', 'system'], {
  message: 'Please select a valid theme',
})

export type Theme = z.infer<typeof themeSchema>

export const appearanceSettingsSchema = z.object({
  theme: themeSchema.default('system'),
  locale: localeSchema,
  timezone: timezoneSchema,
})

export type AppearanceSettingsFormData = z.infer<typeof appearanceSettingsSchema>

// Default appearance settings
export const defaultAppearanceSettings: AppearanceSettingsFormData = {
  theme: 'system',
  locale: 'en',
  timezone: 'Africa/Lagos',
}

// ============================================================================
// Data Export Request Schema
// ============================================================================

export const dataExportRequestSchema = z.object({
  format: z.enum(['json', 'csv', 'pdf']).default('json'),
  includeDocuments: z.boolean().default(true),
  includeTransactions: z.boolean().default(true),
  includeVerifications: z.boolean().default(true),
})

export type DataExportRequestFormData = z.infer<typeof dataExportRequestSchema>

// ============================================================================
// Account Deletion Schema
// ============================================================================

export const accountDeletionSchema = z.object({
  password: z.string().min(1, 'Password is required to delete your account'),
  confirmation: z
    .string()
    .refine((val) => val === 'DELETE', {
      message: 'Please type DELETE to confirm',
    }),
  reason: z.enum([
    'no_longer_needed',
    'found_alternative',
    'privacy_concerns',
    'too_expensive',
    'poor_experience',
    'other',
  ]).optional(),
  feedback: z.string().max(1000, 'Feedback must be less than 1000 characters').optional(),
})

export type AccountDeletionFormData = z.infer<typeof accountDeletionSchema>

// ============================================================================
// Avatar Upload Schema
// ============================================================================

export const avatarUploadSchema = z.object({
  file: z
    .custom<File>((v) => v instanceof File, { message: 'Please select an image file' })
    .refine((file) => file.size <= 5 * 1024 * 1024, {
      message: 'Image must be less than 5MB',
    })
    .refine(
      (file) => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type),
      { message: 'Only JPEG, PNG, WebP, and GIF images are allowed' }
    ),
})

export type AvatarUploadFormData = z.infer<typeof avatarUploadSchema>

// ============================================================================
// Timezone Options (Common Nigerian/African + International)
// ============================================================================

export const timezoneOptions = [
  { value: 'Africa/Lagos', label: 'Lagos (WAT, UTC+1)' },
  { value: 'Africa/Abidjan', label: 'Abidjan (GMT, UTC+0)' },
  { value: 'Africa/Accra', label: 'Accra (GMT, UTC+0)' },
  { value: 'Africa/Cairo', label: 'Cairo (EET, UTC+2)' },
  { value: 'Africa/Johannesburg', label: 'Johannesburg (SAST, UTC+2)' },
  { value: 'Africa/Nairobi', label: 'Nairobi (EAT, UTC+3)' },
  { value: 'Europe/London', label: 'London (GMT/BST, UTC+0/+1)' },
  { value: 'Europe/Paris', label: 'Paris (CET/CEST, UTC+1/+2)' },
  { value: 'America/New_York', label: 'New York (EST/EDT, UTC-5/-4)' },
  { value: 'America/Los_Angeles', label: 'Los Angeles (PST/PDT, UTC-8/-7)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST, UTC+4)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT, UTC+8)' },
] as const

// ============================================================================
// Locale Options
// ============================================================================

export const localeOptions = [
  { value: 'en', label: 'English' },
  { value: 'fr', label: 'Français' },
  { value: 'pt', label: 'Português' },
  { value: 'ar', label: 'العربية' },
] as const
