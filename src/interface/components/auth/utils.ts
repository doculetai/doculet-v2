/**
 * Auth Utilities
 * Helper functions for authentication UI
 */

import type { PasswordStrength, PasswordRequirements } from './types'

// ============================================================================
// Auth Error Codes
// ============================================================================

export const AuthErrorCodes = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  USER_DISABLED: 'USER_DISABLED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  MFA_REQUIRED: 'MFA_REQUIRED',
  MFA_INVALID: 'MFA_INVALID',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  OAUTH_ERROR: 'OAUTH_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  EMAIL_ALREADY_EXISTS: 'EMAIL_ALREADY_EXISTS',
  WEAK_PASSWORD: 'WEAK_PASSWORD',
  MAX_DEVICES_REACHED: 'MAX_DEVICES_REACHED',
} as const

// ============================================================================
// Error Message Mapping (Generic for auth, specific elsewhere)
// ============================================================================

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  [AuthErrorCodes.INVALID_CREDENTIALS]:
    'The email or password you entered is incorrect.',
  [AuthErrorCodes.EMAIL_NOT_VERIFIED]:
    'Please verify your email address before signing in.',
  [AuthErrorCodes.SESSION_EXPIRED]:
    'Your session has expired. Please sign in again.',
  [AuthErrorCodes.TOO_MANY_ATTEMPTS]:
    'Too many failed attempts. Please try again in 15 minutes.',
  [AuthErrorCodes.ACCOUNT_LOCKED]:
    'This account has been temporarily locked. Please try again later.',
  [AuthErrorCodes.USER_DISABLED]:
    'This account has been disabled. Please contact support.',
  [AuthErrorCodes.USER_NOT_FOUND]:
    'The email or password you entered is incorrect.',
  [AuthErrorCodes.MFA_REQUIRED]:
    'Please enter your two-factor authentication code.',
  [AuthErrorCodes.MFA_INVALID]:
    'Invalid authentication code. Please try again.',
  [AuthErrorCodes.TOKEN_EXPIRED]: 'This link has expired. Please request a new one.',
  [AuthErrorCodes.TOKEN_INVALID]:
    'Invalid or malformed link. Please request a new one.',
  [AuthErrorCodes.OAUTH_ERROR]:
    'Unable to sign in with Google. Please try again.',
  [AuthErrorCodes.SERVICE_UNAVAILABLE]:
    'Service temporarily unavailable. Please try again later.',
  [AuthErrorCodes.EMAIL_ALREADY_EXISTS]:
    'An account with this email already exists.',
  [AuthErrorCodes.WEAK_PASSWORD]:
    'Please choose a stronger password.',
  [AuthErrorCodes.MAX_DEVICES_REACHED]:
    'Maximum number of devices reached. Please sign out from another device.',
}

export function getAuthErrorMessage(code: string): string {
  return AUTH_ERROR_MESSAGES[code] ?? 'An unexpected error occurred. Please try again.'
}

// ============================================================================
// Password Strength Calculator
// ============================================================================

export function checkPasswordRequirements(password: string): PasswordRequirements {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  }
}

export function calculatePasswordStrength(password: string): PasswordStrength {
  const requirements = checkPasswordRequirements(password)
  const metRequirements = Object.values(requirements).filter(Boolean).length

  let score: 0 | 1 | 2 | 3 | 4
  let label: PasswordStrength['label']
  let color: string

  if (password.length === 0) {
    score = 0
    label = 'Very Weak'
    color = 'bg-zinc-200'
  } else if (metRequirements <= 1) {
    score = 0
    label = 'Very Weak'
    color = 'bg-error'
  } else if (metRequirements === 2) {
    score = 1
    label = 'Weak'
    color = 'bg-warning'
  } else if (metRequirements === 3) {
    score = 2
    label = 'Fair'
    color = 'bg-yellow-500'
  } else if (metRequirements === 4) {
    score = 3
    label = 'Good'
    color = 'bg-success'
  } else {
    score = 4
    label = 'Strong'
    color = 'bg-brand-primary'
  }

  // Bonus for longer passwords
  if (password.length >= 12 && score < 4) {
    score = Math.min(4, score + 1) as 0 | 1 | 2 | 3 | 4
    if (score === 4) {
      label = 'Strong'
      color = 'bg-brand-primary'
    } else if (score === 3) {
      label = 'Good'
      color = 'bg-success'
    }
  }

  return { score, label, color, requirements }
}

// ============================================================================
// Password Requirements Labels
// ============================================================================

export const PASSWORD_REQUIREMENT_LABELS: Record<keyof PasswordRequirements, string> = {
  minLength: 'At least 8 characters',
  hasUppercase: 'One uppercase letter',
  hasLowercase: 'One lowercase letter',
  hasNumber: 'One number',
  hasSpecialChar: 'One special character (!@#$%^&*)',
}

// ============================================================================
// Role Redirect Paths
// ============================================================================

export function getDefaultRedirectPath(role: string): string {
  const paths: Record<string, string> = {
    student: '/student',
    sponsor: '/sponsor',
    university: '/university',
    admin: '/admin',
  }
  return paths[role] || '/student'
}

// ============================================================================
// Device/Browser Detection
// ============================================================================

export function parseUserAgent(userAgent: string): {
  browser: string
  os: string
  device: string
} {
  let browser = 'Unknown Browser'
  let os = 'Unknown OS'
  let device = 'Desktop'

  // Browser detection
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    browser = 'Chrome'
  } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    browser = 'Safari'
  } else if (userAgent.includes('Firefox')) {
    browser = 'Firefox'
  } else if (userAgent.includes('Edg')) {
    browser = 'Edge'
  }

  // OS detection
  if (userAgent.includes('Windows')) {
    os = 'Windows'
  } else if (userAgent.includes('Mac OS')) {
    os = 'macOS'
  } else if (userAgent.includes('Linux')) {
    os = 'Linux'
  } else if (userAgent.includes('Android')) {
    os = 'Android'
    device = 'Mobile'
  } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
    os = 'iOS'
    device = userAgent.includes('iPad') ? 'Tablet' : 'Mobile'
  }

  return { browser, os, device }
}

// ============================================================================
// Format Session Date
// ============================================================================

export function formatSessionDate(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 1) {
    return 'Just now'
  } else if (diffMins < 60) {
    return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`
  } else if (diffHours < 24) {
    return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`
  } else if (diffDays < 7) {
    return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`
  } else {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    })
  }
}

// ============================================================================
// Generate Backup Codes Display Format
// ============================================================================

export function formatBackupCode(code: string): string {
  // Format as XXXX-XXXX for readability
  if (code.length === 8) {
    return `${code.slice(0, 4)}-${code.slice(4)}`
  }
  return code
}
