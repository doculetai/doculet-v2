/**
 * Auth Handler Registration
 *
 * Registers all authentication command and query handlers with the mediator.
 */

import type { SimpleMediator } from '@/application/shared/cqrs'

// Command Handlers
import { LoginHandler } from '../commands/login'
import { LoginWithMagicLinkHandler } from '../commands/login-with-magic-link'
import { RequestMagicLinkHandler } from '../commands/request-magic-link'
import { LogoutHandler } from '../commands/logout'
import { LogoutAllSessionsHandler } from '../commands/logout-all-sessions'
import { RequestPasswordResetHandler } from '../commands/request-password-reset'
import { ResetPasswordHandler } from '../commands/reset-password'
import { ChangePasswordHandler } from '../commands/change-password'
import { EnableTotpHandler } from '../commands/enable-totp'
import { VerifyTotpHandler } from '../commands/verify-totp'
import { DisableTotpHandler } from '../commands/disable-totp'

// Repository and Service Interfaces
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type {
  IPasswordService,
  ITokenService,
  ILoginAttemptRepository,
  IMagicLinkTokenRepository,
  IPasswordResetTokenRepository,
  IEmailService,
  ICredentialsRepository,
  ITotpSecretRepository,
  IBackupCodesRepository,
  ITotpVerificationService,
  IMagicLinkEmailService,
  IMagicLinkRequestTokenRepository,
} from '../commands'

/**
 * Dependencies required for auth handlers
 */
export interface AuthHandlerDependencies {
  userRepository: IUserRepository
  sessionRepository: ISessionRepository
  loginAttemptRepository: ILoginAttemptRepository
  magicLinkRepository: IMagicLinkTokenRepository
  magicLinkRequestRepository: IMagicLinkRequestTokenRepository
  magicLinkEmailService: IMagicLinkEmailService
  resetTokenRepository: IPasswordResetTokenRepository
  credentialsRepository: ICredentialsRepository
  totpSecretRepository: ITotpSecretRepository
  backupCodesRepository: IBackupCodesRepository
  passwordService: IPasswordService
  tokenService: ITokenService
  emailService: IEmailService
  totpVerificationService: ITotpVerificationService
}

/**
 * Registers all auth handlers with the mediator
 */
export function registerAuthHandlers(
  mediator: SimpleMediator,
  deps: AuthHandlerDependencies
): void {
  // Login Handler
  const loginHandler = new LoginHandler(
    deps.userRepository,
    deps.sessionRepository,
    deps.loginAttemptRepository,
    deps.passwordService,
    deps.tokenService
  )
  mediator.registerCommandHandler(loginHandler.handlesCommand, () => loginHandler)

  // Login with Magic Link Handler
  const loginWithMagicLinkHandler = new LoginWithMagicLinkHandler(
    deps.userRepository,
    deps.sessionRepository,
    deps.magicLinkRepository,
    deps.tokenService
  )
  mediator.registerCommandHandler(
    loginWithMagicLinkHandler.handlesCommand,
    () => loginWithMagicLinkHandler
  )

  // Request Magic Link Handler
  const requestMagicLinkHandler = new RequestMagicLinkHandler(
    deps.userRepository,
    deps.magicLinkRequestRepository,
    deps.magicLinkEmailService
  )
  mediator.registerCommandHandler(
    requestMagicLinkHandler.handlesCommand,
    () => requestMagicLinkHandler
  )

  // Logout Handler
  const logoutHandler = new LogoutHandler(deps.sessionRepository)
  mediator.registerCommandHandler(logoutHandler.handlesCommand, () => logoutHandler)

  // Logout All Sessions Handler
  const logoutAllSessionsHandler = new LogoutAllSessionsHandler(deps.sessionRepository)
  mediator.registerCommandHandler(
    logoutAllSessionsHandler.handlesCommand,
    () => logoutAllSessionsHandler
  )

  // Request Password Reset Handler
  const requestPasswordResetHandler = new RequestPasswordResetHandler(
    deps.userRepository,
    deps.resetTokenRepository,
    deps.emailService
  )
  mediator.registerCommandHandler(
    requestPasswordResetHandler.handlesCommand,
    () => requestPasswordResetHandler
  )

  // Reset Password Handler
  const resetPasswordHandler = new ResetPasswordHandler(
    deps.userRepository,
    deps.sessionRepository,
    deps.resetTokenRepository,
    deps.credentialsRepository,
    deps.passwordService
  )
  mediator.registerCommandHandler(
    resetPasswordHandler.handlesCommand,
    () => resetPasswordHandler
  )

  // Change Password Handler
  const changePasswordHandler = new ChangePasswordHandler(
    deps.userRepository,
    deps.sessionRepository,
    deps.credentialsRepository,
    deps.passwordService
  )
  mediator.registerCommandHandler(
    changePasswordHandler.handlesCommand,
    () => changePasswordHandler
  )

  // Enable TOTP Handler
  const enableTotpHandler = new EnableTotpHandler(
    deps.userRepository,
    deps.totpSecretRepository,
    deps.backupCodesRepository
  )
  mediator.registerCommandHandler(
    enableTotpHandler.handlesCommand,
    () => enableTotpHandler
  )

  // Verify TOTP Handler
  const verifyTotpHandler = new VerifyTotpHandler(
    deps.userRepository,
    deps.sessionRepository,
    deps.totpSecretRepository,
    deps.totpVerificationService,
    deps.tokenService
  )
  mediator.registerCommandHandler(
    verifyTotpHandler.handlesCommand,
    () => verifyTotpHandler
  )

  // Disable TOTP Handler
  const disableTotpHandler = new DisableTotpHandler(
    deps.userRepository,
    deps.totpSecretRepository,
    deps.backupCodesRepository,
    deps.credentialsRepository,
    deps.passwordService
  )
  mediator.registerCommandHandler(
    disableTotpHandler.handlesCommand,
    () => disableTotpHandler
  )
}
