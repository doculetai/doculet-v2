/**
 * Auth Infrastructure
 *
 * Exports all auth-related services and types.
 */

// Types
export * from './types'

// Services
export {
  type IAuthService,
  SupabaseAuthService,
  createSupabaseAuthService,
} from './supabase-auth-service'

export {
  type IGoogleOAuthProvider,
  type GoogleProfile,
  type OAuthCallbackResult,
  GoogleOAuthProvider,
  createGoogleOAuthProvider,
} from './google-oauth-provider'

export {
  type ITotpService,
  TotpService,
  createTotpService,
  validateTotpToken,
  validateBackupCode,
} from './totp-service'

export {
  type IMagicLinkService,
  type MagicLinkTokenData,
  type MagicLinkValidationResult,
  MagicLinkService,
  createMagicLinkService as createMagicLinkServiceFromService,
} from './magic-link-service'

export {
  type IPasswordHasher,
  PasswordHasher,
  createPasswordHasher,
  validatePasswordStrength,
} from './password-hasher'

export {
  type IDeviceFingerprintService,
  type DeviceFingerprintInput,
  type ProcessedFingerprint,
  DeviceFingerprintService,
  createDeviceFingerprintService,
  validateFingerprintInput,
  extractFingerprintFromHeaders,
} from './device-fingerprint-service'

export {
  type ISessionRepository,
  type CreateSessionData,
  type UpdateSessionData,
  type SessionFilterOptions,
  SessionRepository,
  createSessionRepository,
} from './session-repository'

// Authentication Service (Domain Interface Implementation)
export {
  type SupabaseAuthConfig,
  SupabaseAuthenticationService,
  createSupabaseAuthenticationService,
} from './supabase-authentication-service'

// Auth Service Adapters (Application Layer Interface Implementations)
export {
  SupabaseAuthRegistrationService,
  SupabaseProfileCreationService,
  SupabaseEmailVerificationService,
  SupabaseProfileVerificationService,
  SupabaseOAuthExchangeService,
  SupabaseProfileLookupService,
  SupabaseAuthLogoutService,
  SupabaseMagicLinkService,
  SupabasePasswordResetService,
  SupabaseGetUserService,
  SupabaseUserRoleService,
  createAuthRegistrationService,
  createProfileCreationService,
  createEmailVerificationService,
  createProfileVerificationService,
  createOAuthExchangeService,
  createProfileLookupService,
  createAuthLogoutService,
  createMagicLinkService,
  createPasswordResetService,
  createGetUserService,
  createUserRoleService,
} from './supabase-auth-adapters'
