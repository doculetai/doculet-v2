/**
 * Auth Component Types
 * Type definitions for authentication UI components
 */

import type { ReactNode } from 'react'

// ============================================================================
// Auth Action Results
// ============================================================================

export interface AuthActionResult {
  success: boolean
  error?: string
  errorCode?: string
  redirectTo?: string
  requiresMfa?: boolean
  factorId?: string
  // User data from successful login
  user?: {
    id: string
    email: string
    role: string
    firstName?: string
    lastName?: string
    emailVerified?: boolean
    onboardingCompleted?: boolean
  }
  // Session data
  session?: {
    accessToken: string
    refreshToken?: string
    expiresAt?: number
    expiresIn?: number
  }
  // Full API response data (for compatibility)
  data?: {
    user?: {
      id: string
      email: string
      role: string
      firstName?: string
      lastName?: string
      emailVerified?: boolean
      onboardingCompleted?: boolean
    }
    session?: {
      accessToken: string
      refreshToken?: string
      expiresAt?: number
      expiresIn?: number
    }
  }
}

// ============================================================================
// User Roles
// ============================================================================

export type UserRole = 'student' | 'sponsor' | 'university' | 'admin'

/** Signup-allowed roles (excludes admin) */
export type SignupRole = 'student' | 'sponsor' | 'university'

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  sponsor: 'Sponsor',
  university: 'University',
  admin: 'Administrator',
}

export const USER_ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  student: 'Verify your financial documents for university applications',
  sponsor: 'Manage sponsorship and attestations for students',
  university: 'Verify student financial documentation',
  admin: 'Platform administration',
}

// ============================================================================
// Form States
// ============================================================================

export interface AuthFormState {
  isSubmitting: boolean
  error: string | null
  success: boolean
}

// ============================================================================
// Callback Types
// ============================================================================

export type OnAuthSuccess = (result: AuthActionResult) => void
export type OnAuthError = (error: string, code?: string) => void

// ============================================================================
// Password Strength
// ============================================================================

export interface PasswordRequirements {
  minLength: boolean
  hasUppercase: boolean
  hasLowercase: boolean
  hasNumber: boolean
  hasSpecialChar: boolean
}

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong'
  color: string
  requirements: PasswordRequirements
}

// ============================================================================
// Session
// ============================================================================

export interface UserSession {
  id: string
  deviceName: string
  browser: string
  operatingSystem: string
  ipAddress: string
  city?: string
  country?: string
  lastActivityAt: Date
  createdAt: Date
  isCurrent: boolean
}

// ============================================================================
// MFA / TOTP
// ============================================================================

export interface TotpSetupData {
  secret: string
  qrCodeDataUrl: string
  uri: string
  backupCodes: string[]
}

export type MfaStep = 'qr' | 'verify' | 'backup' | 'complete'

// ============================================================================
// Component Props
// ============================================================================

export interface AuthCardProps {
  children: ReactNode
  className?: string
  maxWidth?: 'sm' | 'md' | 'lg'
}

export interface AuthHeaderProps {
  title: string
  subtitle?: string
  showLogo?: boolean
}

export interface LoginFormProps {
  defaultEmail?: string
  redirectTo?: string
  onSuccess?: OnAuthSuccess
  onMfaRequired?: (factorId: string) => void
  showRememberMe?: boolean
  showForgotPassword?: boolean
  showMagicLink?: boolean
}

export interface SignupFormProps {
  defaultRole?: SignupRole
  inviteToken?: string
  redirectTo?: string
  onSuccess?: OnAuthSuccess
  showTermsLink?: boolean
  allowedRoles?: SignupRole[]
}

export interface ForgotPasswordFormProps {
  defaultEmail?: string
  onSuccess?: () => void
  onBackToLogin?: () => void
}

export interface ResetPasswordFormProps {
  token: string
  onSuccess?: () => void
  onExpired?: () => void
}

export interface MagicLinkFormProps {
  defaultEmail?: string
  onSuccess?: () => void
  onBackToLogin?: () => void
}

export interface MagicLinkVerifyProps {
  token: string
  onSuccess?: (redirectTo: string) => void
  onError?: (error: string) => void
}

export interface GoogleSignInButtonProps {
  redirectTo?: string
  disabled?: boolean
  fullWidth?: boolean
  size?: 'md' | 'lg'
}

export interface SocialDividerProps {
  text?: string
}

export interface PasswordStrengthMeterProps {
  password: string
  showRequirements?: boolean
}

export interface TotpSetupModalProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  email: string
}

export interface TotpVerifyFormProps {
  factorId?: string
  pendingSessionToken?: string
  isSetupVerification?: boolean
  onSuccess?: () => void
  onCancel?: () => void
  showBackupCodeOption?: boolean
}

export interface SessionsTableProps {
  sessions: UserSession[]
  currentSessionId: string
  onRevokeSession?: (sessionId: string) => void
  onRevokeAllOther?: () => void
  isLoading?: boolean
}
