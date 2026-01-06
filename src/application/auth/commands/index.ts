/**
 * Auth Commands
 *
 * Barrel export for all authentication commands and handlers.
 */

// Login
export { LoginCommand, LoginHandler } from './login'
export type { IPasswordService, ITokenService, ILoginAttemptRepository } from './login'

// Login with Magic Link
export { LoginWithMagicLinkCommand, LoginWithMagicLinkHandler } from './login-with-magic-link'
export type { IMagicLinkTokenRepository } from './login-with-magic-link'

// Request Magic Link
export { RequestMagicLinkCommand, RequestMagicLinkHandler } from './request-magic-link'
export type {
  IMagicLinkTokenRepository as IMagicLinkRequestTokenRepository,
  IMagicLinkEmailService,
  MagicLinkTokenRecord,
} from './request-magic-link'

// Logout
export { LogoutCommand, LogoutHandler } from './logout'

// Logout All Sessions
export { LogoutAllSessionsCommand, LogoutAllSessionsHandler } from './logout-all-sessions'

// Request Password Reset
export { RequestPasswordResetCommand, RequestPasswordResetHandler } from './request-password-reset'
export type {
  IPasswordResetTokenRepository,
  IEmailService,
  PasswordResetToken,
} from './request-password-reset'

// Reset Password
export { ResetPasswordCommand, ResetPasswordHandler } from './reset-password'
export type { ICredentialsRepository } from './reset-password'

// Change Password
export { ChangePasswordCommand, ChangePasswordHandler } from './change-password'

// Enable TOTP
export { EnableTotpCommand, EnableTotpHandler } from './enable-totp'
export type { ITotpSecretRepository, IBackupCodesRepository } from './enable-totp'

// Verify TOTP
export { VerifyTotpCommand, VerifyTotpHandler } from './verify-totp'
export type { ITotpVerificationService } from './verify-totp'

// Disable TOTP
export { DisableTotpCommand, DisableTotpHandler } from './disable-totp'
export type { DisableTotpResultDTO } from './disable-totp'

// Register
export { RegisterCommand, RegisterHandler } from './register'
export type {
  RegisterResultDTO,
  IAuthRegistrationService,
  IProfileCreationService,
} from './register'

// Verify Email
export { VerifyEmailCommand, VerifyEmailHandler } from './verify-email'
export type {
  VerifyEmailResultDTO,
  IEmailVerificationService,
  IProfileVerificationService,
} from './verify-email'

// Exchange OAuth Code
export { ExchangeOAuthCodeCommand, ExchangeOAuthCodeHandler } from './exchange-oauth-code'
export type {
  OAuthExchangeResultDTO,
  IOAuthExchangeService,
  IProfileLookupService,
} from './exchange-oauth-code'

// Supabase Logout (simplified logout using Supabase Auth)
export { SupabaseLogoutCommand, SupabaseLogoutHandler } from './supabase-logout'
export type {
  SupabaseLogoutResultDTO,
  ISupabaseAuthLogoutService,
} from './supabase-logout'

// Supabase Magic Link (simplified magic link using Supabase Auth)
export { SupabaseMagicLinkCommand, SupabaseMagicLinkHandler } from './supabase-magic-link'
export type {
  SupabaseMagicLinkResultDTO,
  ISupabaseMagicLinkService,
} from './supabase-magic-link'

// Supabase Password Reset (simplified password reset using Supabase Auth)
export { SupabasePasswordResetCommand, SupabasePasswordResetHandler } from './supabase-password-reset'
export type {
  SupabasePasswordResetResultDTO,
  ISupabasePasswordResetService,
} from './supabase-password-reset'
