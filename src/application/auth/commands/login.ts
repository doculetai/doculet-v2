/**
 * Login Command
 *
 * Authenticates a user with email and password.
 * Returns session on success, or requires TOTP if 2FA is enabled.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthSession } from '@/domain/auth/aggregates/auth-session'
import { DeviceFingerprint, type DeviceFingerprintData } from '@/domain/auth/value-objects/device-fingerprint'
import { LoginAttempt } from '@/domain/auth/entities/login-attempt'
import { AuthDomainService } from '@/domain/auth/services/auth-domain-service'
import {
  InvalidCredentialsError,
  AccountLockedError,
} from '@/domain/auth/errors/auth-errors'
// Events imported for future use when event dispatcher is integrated
import type {
  UserLoggedInEvent as _UserLoggedInEvent,
  LoginAttemptFailedEvent as _LoginAttemptFailedEvent,
} from '@/domain/auth/events/auth-events'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { SessionDTO, LoginResultDTO, TotpRequiredDTO } from '../dto/auth-dto'

/**
 * Login command input
 */
export class LoginCommand extends BaseCommand<LoginResultDTO | TotpRequiredDTO> {
  readonly commandType = 'auth.login'

  constructor(
    readonly email: string,
    readonly password: string,
    readonly ipAddress?: string,
    readonly userAgent?: string,
    readonly deviceFingerprint?: DeviceFingerprintData,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Service interface for password verification
 */
export interface IPasswordService {
  verify(plainPassword: string, hashedPassword: string): Promise<boolean>
  hash(password: string): Promise<string>
}

/**
 * Service interface for token generation
 */
export interface ITokenService {
  generateAccessToken(userId: string, sessionId: string): string
  generateRefreshToken(userId: string, sessionId: string): string
  getAccessTokenExpiry(): number
}

/**
 * Login attempt repository interface
 */
export interface ILoginAttemptRepository {
  findRecentByEmail(email: string, withinMinutes: number): Promise<LoginAttempt[]>
  save(attempt: LoginAttempt): Promise<void>
}

/**
 * Handler for LoginCommand
 */
export class LoginHandler
  implements ICommandHandler<LoginCommand, LoginResultDTO | TotpRequiredDTO>
{
  readonly handlesCommand = 'auth.login'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly loginAttemptRepository: ILoginAttemptRepository,
    private readonly passwordService: IPasswordService,
    private readonly tokenService: ITokenService
  ) {}

  async execute(
    command: LoginCommand
  ): Promise<Result<LoginResultDTO | TotpRequiredDTO, ApplicationError>> {
    // 1. Check rate limiting based on recent login attempts
    const recentAttempts = await this.loginAttemptRepository.findRecentByEmail(
      command.email,
      15
    )

    const rateLimitCheck = AuthDomainService.checkLoginAttempts(recentAttempts)
    if (!Result.isOk(rateLimitCheck)) {
      // Record blocked attempt
      const blockedAttemptResult = LoginAttempt.create({
        email: command.email,
        ipAddress: command.ipAddress ?? 'unknown',
        userAgent: command.userAgent,
        status: 'blocked',
        failureReason: 'rate_limited',
      })
      if (Result.isOk(blockedAttemptResult)) {
        await this.loginAttemptRepository.save(blockedAttemptResult.value)
      }

      if (rateLimitCheck.error instanceof AccountLockedError) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.RATE_LIMITED,
            rateLimitCheck.error.message
          )
        )
      }
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.RATE_LIMITED,
          'Too many login attempts. Please try again later.'
        )
      )
    }

    // 2. Find user by email
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(command.email)
    if (!Result.isOk(emailResult)) {
      return this.recordFailedAttempt(
        command,
        'invalid_email',
        new InvalidCredentialsError()
      )
    }

    const userResult = await this.userRepository.findByEmail(emailResult.value)
    if (!Result.isOk(userResult)) {
      return this.recordFailedAttempt(
        command,
        'user_not_found',
        new InvalidCredentialsError()
      )
    }

    const user = userResult.value

    // 3. Check if user can login
    if (!user.isActive) {
      return this.recordFailedAttempt(
        command,
        'account_inactive',
        new AccountLockedError(undefined, 'Account is not active')
      )
    }

    // 4. Verify password (assuming user has passwordHash in state)
    // Note: The actual password hash would be stored in the user's auth credentials
    // For now, we assume there's a way to get it
    // We need to retrieve the password hash from a credentials store
    // This is a simplified approach - in production, use a separate credentials repository
    const passwordHash = await this.getPasswordHash(user.id.value)
    if (!passwordHash) {
      return this.recordFailedAttempt(
        command,
        'no_password',
        new InvalidCredentialsError()
      )
    }

    const passwordValid = await this.passwordService.verify(
      command.password,
      passwordHash
    )

    if (!passwordValid) {
      return this.recordFailedAttempt(
        command,
        'invalid_password',
        new InvalidCredentialsError()
      )
    }

    // 5. Check if TOTP is required
    if (user.has2FA) {
      // Create a pending session token for TOTP verification
      const pendingSessionResult = AuthSession.create({
        userId: user.id.value,
        ipAddress: command.ipAddress,
        userAgent: command.userAgent,
        deviceFingerprint: command.deviceFingerprint
          ? (() => {
              const fpResult = DeviceFingerprint.create(command.deviceFingerprint)
              return Result.isOk(fpResult) ? fpResult.value : undefined
            })()
          : undefined,
      })

      if (!Result.isOk(pendingSessionResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            pendingSessionResult.error.message
          )
        )
      }

      const pendingSession = pendingSessionResult.value

      // Save pending session
      const saveResult = await this.sessionRepository.save(pendingSession)
      if (!Result.isOk(saveResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.PERSISTENCE_ERROR,
            'Failed to create pending session'
          )
        )
      }

      const totpRequired: TotpRequiredDTO = {
        totpRequired: true,
        pendingSessionToken: pendingSession.tokenValue,
        message: 'Two-factor authentication code required',
      }

      return Result.ok(totpRequired)
    }

    // 6. Create session
    let deviceFp: DeviceFingerprint | undefined
    if (command.deviceFingerprint) {
      const fpResult = DeviceFingerprint.create(command.deviceFingerprint)
      if (Result.isOk(fpResult)) {
        deviceFp = fpResult.value
      }
    }

    const sessionResult = AuthSession.create({
      userId: user.id.value,
      deviceFingerprint: deviceFp,
      ipAddress: command.ipAddress,
      userAgent: command.userAgent,
    })

    if (!Result.isOk(sessionResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          sessionResult.error.message
        )
      )
    }

    const session = sessionResult.value

    // 7. Save session
    const saveResult = await this.sessionRepository.save(session)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to create session'
        )
      )
    }

    // 8. Record successful login attempt
    const successAttemptResult = LoginAttempt.create({
      userId: user.id.value,
      email: command.email,
      ipAddress: command.ipAddress ?? 'unknown',
      userAgent: command.userAgent,
      status: 'success',
    })
    if (Result.isOk(successAttemptResult)) {
      await this.loginAttemptRepository.save(successAttemptResult.value)
    }

    // 9. Record login on user aggregate
    user.recordLogin({
      ipAddress: command.ipAddress,
      userAgent: command.userAgent,
    })

    // 10. Generate tokens
    const accessToken = this.tokenService.generateAccessToken(
      user.id.value,
      session.id.value
    )
    const refreshToken = this.tokenService.generateRefreshToken(
      user.id.value,
      session.id.value
    )

    // 11. Build response
    const sessionDTO: SessionDTO = {
      id: session.id.value,
      userId: session.userId,
      status: session.status,
      ipAddress: session.ipAddress,
      userAgent: session.userAgent,
      deviceFingerprint: session.deviceFingerprint?.hash,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
      lastActivityAt: session.lastActivityAt,
      isCurrentSession: true,
    }

    const loginResult: LoginResultDTO = {
      session: sessionDTO,
      accessToken,
      refreshToken,
      expiresIn: this.tokenService.getAccessTokenExpiry(),
      user: {
        id: user.id.value,
        email: user.email.value,
        role: user.role.value,
        fullName: user.fullName,
        has2FA: user.has2FA,
      },
    }

    return Result.ok(loginResult)
  }

  private async recordFailedAttempt(
    command: LoginCommand,
    reason: string,
    error: InvalidCredentialsError | AccountLockedError
  ): Promise<Result<never, ApplicationError>> {
    const failedAttemptResult = LoginAttempt.create({
      email: command.email,
      ipAddress: command.ipAddress ?? 'unknown',
      userAgent: command.userAgent,
      status: 'failed',
      failureReason: reason,
    })
    if (Result.isOk(failedAttemptResult)) {
      await this.loginAttemptRepository.save(failedAttemptResult.value)
    }

    if (error instanceof AccountLockedError) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.APP_UNAUTHORIZED, error.message)
      )
    }

    return Result.fail(
      new ApplicationError(
        AppErrorCodes.APP_UNAUTHORIZED,
        'Invalid email or password'
      )
    )
  }

  // This would typically be a separate credentials repository
  private async getPasswordHash(_userId: string): Promise<string | null> {
    // In a real implementation, this would fetch from a credentials table
    // For now, we return null to indicate the method signature
    // The actual implementation will be in the infrastructure layer
    return null
  }
}
