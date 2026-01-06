/**
 * Auth Components
 *
 * Authentication UI components for login, signup, and password management.
 */

// Forms
export { LoginForm } from './LoginForm'
export { SignupForm } from './SignupForm'
export { PasswordResetForm } from './PasswordResetForm'
export type { PasswordResetFormData, PasswordResetFormErrors, PasswordResetFormProps } from './PasswordResetForm'

// Types from types.ts
export type {
  LoginFormProps,
  SignupFormProps,
  ResetPasswordFormProps,
  ForgotPasswordFormProps,
  AuthActionResult,
  UserRole,
  SignupRole,
  AuthFormState,
  PasswordStrength,
  PasswordRequirements,
  TotpSetupData,
  MfaStep,
  UserSession,
} from './types'
export { USER_ROLE_LABELS, USER_ROLE_DESCRIPTIONS } from './types'

// Form data types from schemas
export type { LoginFormData, SignupFormData, ResetPasswordFormData, ForgotPasswordFormData } from './schemas'

// Buttons
export { GoogleAuthButton } from './GoogleAuthButton'
export type { GoogleAuthButtonProps } from './GoogleAuthButton'

export { MagicLinkButton } from './MagicLinkButton'
export type { MagicLinkButtonProps } from './MagicLinkButton'

// Selectors
export { RoleSelector } from './RoleSelector'
export type { RoleSelectorProps } from './RoleSelector'

// Inputs
export { TotpInput } from './TotpInput'
export type { TotpInputProps } from './TotpInput'

// Magic Link
export { MagicLinkForm } from './MagicLinkForm'

// TOTP / MFA
export { TotpVerifyForm } from './TotpVerifyForm'
export { TotpSetupModal } from './TotpSetupModal'

// Logout
export { LogoutButton } from './LogoutButton'
export type { LogoutButtonProps } from './LogoutButton'
