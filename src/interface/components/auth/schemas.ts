/**
 * Auth Form Validation Schemas
 * Zod schemas for authentication forms with strong password policy
 */

import { z } from 'zod'

// ============================================================================
// Password Schema (Strong Policy)
// 8+ chars, uppercase, lowercase, number, special char
// ============================================================================

export const passwordSchema = z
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

// ============================================================================
// Email Schema
// ============================================================================

export const emailSchema = z
  .string()
  .min(1, 'Email is required')
  .email('Please enter a valid email address')
  .max(255, 'Email must be less than 255 characters')

// ============================================================================
// Login Form Schema
// ============================================================================

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().default(false),
})

export type LoginFormData = z.infer<typeof loginSchema>

/** Input type for login form (before defaults are applied) */
export type LoginFormInput = z.input<typeof loginSchema>

// ============================================================================
// Signup Form Schema
// ============================================================================

export const signupSchema = z
  .object({
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    firstName: z
      .string()
      .min(2, 'First name must be at least 2 characters')
      .max(50, 'First name must be less than 50 characters'),
    lastName: z
      .string()
      .min(2, 'Last name must be at least 2 characters')
      .max(50, 'Last name must be less than 50 characters'),
    role: z.enum(['student', 'sponsor', 'university'], {
      message: 'Please select an account type',
    }),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the terms and conditions',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type SignupFormData = z.infer<typeof signupSchema>

// ============================================================================
// Forgot Password Schema
// ============================================================================

export const forgotPasswordSchema = z.object({
  email: emailSchema,
})

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>

// ============================================================================
// Reset Password Schema
// ============================================================================

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>

// ============================================================================
// Change Password Schema
// ============================================================================

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: 'New password must be different from current password',
    path: ['newPassword'],
  })

export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>

// ============================================================================
// Magic Link Schema
// ============================================================================

export const magicLinkSchema = z.object({
  email: emailSchema,
})

export type MagicLinkFormData = z.infer<typeof magicLinkSchema>

// ============================================================================
// TOTP Verify Schema
// ============================================================================

export const totpVerifySchema = z.object({
  code: z
    .string()
    .length(6, 'Code must be 6 digits')
    .regex(/^\d{6}$/, 'Code must contain only digits'),
})

export type TotpVerifyFormData = z.infer<typeof totpVerifySchema>

// ============================================================================
// Backup Code Schema
// ============================================================================

export const backupCodeSchema = z.object({
  code: z
    .string()
    .min(8, 'Backup code must be at least 8 characters')
    .max(12, 'Backup code must be at most 12 characters')
    .transform((val) => val.toUpperCase().replace(/[^A-Z0-9]/g, '')),
})

export type BackupCodeFormData = z.infer<typeof backupCodeSchema>

// ============================================================================
// TOTP Setup Schema
// ============================================================================

export const totpSetupSchema = z.object({
  password: z.string().min(1, 'Password is required to enable 2FA'),
})

export type TotpSetupFormData = z.infer<typeof totpSetupSchema>

// ============================================================================
// TOTP Disable Schema
// ============================================================================

export const totpDisableSchema = z.object({
  password: z.string().min(1, 'Password is required to disable 2FA'),
  code: z
    .string()
    .length(6)
    .regex(/^\d{6}$/)
    .optional(),
})

export type TotpDisableFormData = z.infer<typeof totpDisableSchema>
