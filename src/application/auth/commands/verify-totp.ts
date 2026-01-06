/**
 * Verify TOTP Command
 *
 * Verifies a TOTP code during login or setup confirmation.
 * Can be used for both initial setup verification and ongoing login verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AuthSession } from '@/domain/auth/aggregates/auth-session'
import {
  InvalidTotpError,
  SessionNotFoundError,
  TotpNotEnabledError,
} from '@/domain/auth/errors/auth-errors'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { ITotpSecretRepository } from './enable-totp'
import type { ITokenService } from './login'
import type { SessionDTO, LoginResultDTO } from '../dto/auth-dto'

/**
 * TOTP verification service interface
 */
export interface ITotpVerificationService {
  verify(secret: string, code: string, window?: number): boolean
}

/**
 * Verify TOTP command input
 */
export class VerifyTotpCommand extends BaseCommand<LoginResultDTO> {
  readonly commandType = 'auth.verify_totp'

  constructor(
    readonly pendingSessionToken: string,
    readonly totpCode: string,
    readonly isSetupVerification: boolean = false,
    readonly userId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for VerifyTotpCommand
 */
export class VerifyTotpHandler
  implements ICommandHandler<VerifyTotpCommand, LoginResultDTO>
{
  readonly handlesCommand = 'auth.verify_totp'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly totpSecretRepository: ITotpSecretRepository,
    private readonly totpVerificationService: ITotpVerificationService,
    private readonly tokenService: ITokenService
  ) {}

  async execute(
    command: VerifyTotpCommand
  ): Promise<Result<LoginResultDTO, ApplicationError>> {
    // 1. Validate TOTP code format (6 digits)
    if (!/^\d{6}$/.test(command.totpCode)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'TOTP code must be 6 digits'
        )
      )
    }

    let userId: string
    let session: AuthSession | null = null

    if (command.isSetupVerification) {
      // Setup verification - use provided userId
      if (!command.userId) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            'User ID required for setup verification'
          )
        )
      }
      userId = command.userId
    } else {
      // Login verification - find pending session by token
      const sessionResult = await this.sessionRepository.findByToken(
        command.pendingSessionToken
      )
      if (!Result.isOk(sessionResult) || !sessionResult.value) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            new SessionNotFoundError().message
          )
        )
      }

      session = sessionResult.value
      userId = session.userId
    }

    // 2. Get the TOTP secret for the user
    const totpSecret = await this.totpSecretRepository.findByUserId(userId)
    if (!totpSecret) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new TotpNotEnabledError().message
        )
      )
    }

    // 3. Verify the TOTP code
    const isValid = this.totpVerificationService.verify(
      totpSecret.secret,
      command.totpCode
    )

    if (!isValid) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          new InvalidTotpError().message
        )
      )
    }

    // 4. If this is setup verification, enable 2FA for the user
    if (command.isSetupVerification) {
      const { UserId } = await import('@/domain/user/value-objects')
      const userIdObj = UserId.fromTrusted(userId)
      const userResult = await this.userRepository.findById(userIdObj)
      if (!Result.isOk(userResult)) {
        return Result.fail(
          new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
        )
      }

      const user = userResult.value
      user.updatePreferences({
        twoFactorEnabled: true,
        twoFactorMethod: 'totp',
      })

      await this.userRepository.update(user)

      // Create a session for the response
      const sessionResult = AuthSession.create({ userId })
      if (!Result.isOk(sessionResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            sessionResult.error.message
          )
        )
      }
      session = sessionResult.value
      await this.sessionRepository.save(session)
    }

    // 5. Get user for response
    const { UserId } = await import('@/domain/user/value-objects')
    const userIdObj = UserId.fromTrusted(userId)
    const userResult = await this.userRepository.findById(userIdObj)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    const user = userResult.value

    // 6. Ensure we have a session
    if (!session) {
      const newSessionResult = AuthSession.create({ userId })
      if (!Result.isOk(newSessionResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            newSessionResult.error.message
          )
        )
      }
      session = newSessionResult.value
      await this.sessionRepository.save(session)
    }

    // 7. Generate tokens
    const accessToken = this.tokenService.generateAccessToken(
      userId,
      session.id.value
    )
    const refreshToken = this.tokenService.generateRefreshToken(
      userId,
      session.id.value
    )

    // 8. Build response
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
        has2FA: true,
      },
    }

    return Result.ok(loginResult)
  }
}
