/**
 * Auth Context Application Layer
 *
 * This module exports all commands, queries, and DTOs for the auth context.
 */

// Commands
export {
  LoginCommand,
  LoginHandler,
  LoginWithMagicLinkCommand,
  LoginWithMagicLinkHandler,
  RequestMagicLinkCommand,
  RequestMagicLinkHandler,
  LogoutCommand,
  LogoutHandler,
  LogoutAllSessionsCommand,
  LogoutAllSessionsHandler,
  RequestPasswordResetCommand,
  RequestPasswordResetHandler,
  ResetPasswordCommand,
  ResetPasswordHandler,
  ChangePasswordCommand,
  ChangePasswordHandler,
  EnableTotpCommand,
  EnableTotpHandler,
  VerifyTotpCommand,
  VerifyTotpHandler,
  DisableTotpCommand,
  DisableTotpHandler,
  type IPasswordService,
  type ITokenService,
  type ILoginAttemptRepository,
  type IMagicLinkTokenRepository,
  type IMagicLinkRequestTokenRepository,
  type IMagicLinkEmailService,
  type MagicLinkTokenRecord,
  type IPasswordResetTokenRepository,
  type IEmailService,
  type ICredentialsRepository,
  type ITotpSecretRepository,
  type IBackupCodesRepository,
  type ITotpVerificationService,
  type PasswordResetToken,
  type DisableTotpResultDTO,
} from './commands'

// Queries
export {
  GetCurrentSessionQuery,
  GetCurrentSessionHandler,
  GetActiveSessionsQuery,
  GetActiveSessionsHandler,
  GetTotpStatusQuery,
  GetTotpStatusHandler,
  GetLoginHistoryQuery,
  GetLoginHistoryHandler,
  type IBackupCodesQueryRepository,
  type ITotpSecretQueryRepository,
  type ILoginHistoryRepository,
  type LoginAttemptEntity,
} from './queries'

// DTOs
export type {
  SessionDTO,
  LoginResultDTO,
  TotpRequiredDTO,
  TotpSetupDTO,
  TotpStatusDTO,
  LoginHistoryDTO,
  MagicLinkRequestDTO,
  PasswordResetRequestDTO,
  PasswordChangeDTO,
  LogoutResultDTO,
  LogoutAllResultDTO,
} from './dto'

// Handler registration
export { registerAuthHandlers, type AuthHandlerDependencies } from './handlers'
