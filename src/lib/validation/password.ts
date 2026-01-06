/**
 * Password Validation Utilities
 *
 * Shared password validation logic using Zod schemas.
 * Provides consistent password requirements across the application.
 */

import { z } from 'zod'

/**
 * Password requirements interface
 */
export interface PasswordRequirements {
  minLength: boolean
  hasUppercase: boolean
  hasLowercase: boolean
  hasNumber: boolean
  hasSpecialChar: boolean
  isValid: boolean
}

/**
 * Password validation schema
 * Requirements:
 * - Minimum 8 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 * - At least one special character
 */
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')

/**
 * Validate password against requirements
 *
 * @param password - Password to validate
 * @returns Validation result with detailed requirements
 *
 * @example
 * const result = checkPasswordRequirements('MyP@ss123')
 * // { minLength: true, hasUppercase: true, ... }
 */
export function checkPasswordRequirements(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[^A-Za-z0-9]/.test(password),
    isValid:
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[0-9]/.test(password) &&
      /[^A-Za-z0-9]/.test(password),
  }
}

/**
 * Validate password and return error message if invalid
 *
 * @param password - Password to validate
 * @returns Error message or undefined if valid
 *
 * @example
 * const error = validatePassword('weak')
 * // "Password must be at least 8 characters"
 */
export function validatePassword(password: string): string | undefined {
  const result = passwordSchema.safeParse(password)
  if (!result.success) {
    return result.error.issues[0]?.message
  }
  return undefined
}

/**
 * Validate password confirmation
 *
 * @param password - Original password
 * @param confirmPassword - Confirmation password
 * @returns Error message or undefined if valid
 *
 * @example
 * const error = validatePasswordConfirmation('password123', 'password456')
 * // "Passwords do not match"
 */
export function validatePasswordConfirmation(
  password: string,
  confirmPassword: string
): string | undefined {
  if (!confirmPassword) {
    return 'Please confirm your password'
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match'
  }
  return undefined
}

/**
 * Combined password and confirmation validation schema
 */
export const passwordWithConfirmationSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

/**
 * Get password strength score (0-4)
 *
 * @param password - Password to score
 * @returns Strength score (0 = very weak, 4 = very strong)
 */
export function getPasswordStrength(password: string): number {
  if (!password) return 0

  let score = 0

  // Length check
  if (password.length >= 8) score++
  if (password.length >= 12) score++

  // Character variety
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  return Math.min(score, 4)
}

/**
 * Get password strength label
 *
 * @param password - Password to evaluate
 * @returns Strength label
 */
export function getPasswordStrengthLabel(password: string): 'weak' | 'fair' | 'good' | 'strong' {
  const strength = getPasswordStrength(password)
  if (strength <= 1) return 'weak'
  if (strength === 2) return 'fair'
  if (strength === 3) return 'good'
  return 'strong'
}

