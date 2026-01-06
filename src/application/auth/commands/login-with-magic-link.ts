/**
 * Login With Magic Link Command
 *
 * Authenticates a user using a magic link token.
 * Validates the token and creates a new session.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthSession } from '@/domain/auth/aggregates/auth-session'
import { DeviceFingerprint, type DeviceFingerprintData } from '@/domain/auth/value-objects/device-fingerprint'
import { MagicLinkToken } from '@/domain/auth/value-objects/magic-link-token'
import {
  InvalidMagicLinkError,
  MagicLinkExpiredError,
} from '@/domain/auth/errors/auth-errors'
// MagicLinkUsedError and UserLoggedInEvent are reserved for future event sourcing integration
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { SessionDTO, LoginResultDTO } from '../dto/auth-dto'
import type { ITokenService } from './login'

/**
 * Magic link token repository interface
 */
export interface IMagicLinkTokenRepository {
  findByToken(token: string): Promise<MagicLinkToken | null>
  markAsUsed(token: string): Promise<void>
  delete(token: string): Promise<void>
}

/**
 * Login with magic link command input
 */
export class LoginWithMagicLinkCommand extends BaseCommand<LoginResultDTO> {
  readonly commandType = 'auth.login_with_magic_link'

  constructor(
    readonly token: string,
    readonly ipAddress?: string,
    readonly userAgent?: string,
    readonly deviceFingerprint?: DeviceFingerprintData,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for LoginWithMagicLinkCommand
 */
export class LoginWithMagicLinkHandler
  implements ICommandHandler<LoginWithMagicLinkCommand, LoginResultDTO>
{
  readonly handlesCommand = 'auth.login_with_magic_link'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly magicLinkRepository: IMagicLinkTokenRepository,
    private readonly tokenService: ITokenService
  ) {}

  async execute(
    command: LoginWithMagicLinkCommand
  ): Promise<Result<LoginResultDTO, ApplicationError>> {
    // 1. Validate token format
    if (!MagicLinkToken.isValidFormat(command.token)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid magic link format'
        )
      )
    }

    // 2. Find the magic link token
    const magicLink = await this.magicLinkRepository.findByToken(command.token)
    if (!magicLink) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new InvalidMagicLinkError().message
        )
      )
    }

    // 3. Check if token is expired
    if (magicLink.isExpired) {
      await this.magicLinkRepository.delete(command.token)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new MagicLinkExpiredError().message
        )
      )
    }

    // 4. Find user by email from magic link
    const { Email } = await import('@/domain/user/value-objects')
    const emailResult = Email.create(magicLink.email)
    if (!Result.isOk(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid email in magic link'
        )
      )
    }

    const userResult = await this.userRepository.findByEmail(emailResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    const user = userResult.value

    // 5. Check if user can login
    if (!user.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Account is not active'
        )
      )
    }

    // 6. Mark magic link as used
    await this.magicLinkRepository.markAsUsed(command.token)

    // 7. Create session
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

    // 8. Save session
    const saveResult = await this.sessionRepository.save(session)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          'Failed to create session'
        )
      )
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
}
