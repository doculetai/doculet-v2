/**
 * Reset Password Command
 *
 * Resets a user's password using a valid reset token.
 * Invalidates all existing sessions after password reset.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Password } from '@/domain/auth/value-objects/password'
import {
  InvalidPasswordResetTokenError,
  PasswordResetExpiredError,
} from '@/domain/auth/errors/auth-errors'
import type { PasswordChangedEvent as _PasswordChangedEvent } from '@/domain/auth/events/auth-events'
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IPasswordResetTokenRepository } from './request-password-reset'
import type { IPasswordService } from './login'
import type { PasswordChangeDTO } from '../dto/auth-dto'

/**
 * Credentials repository interface
 */
export interface ICredentialsRepository {
  updatePassword(userId: string, hashedPassword: string): Promise<void>
  getPasswordHash(userId: string): Promise<string | null>
}

/**
 * Reset password command input
 */
export class ResetPasswordCommand extends BaseCommand<PasswordChangeDTO> {
  readonly commandType = 'auth.reset_password'

  constructor(
    readonly token: string,
    readonly newPassword: string,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ResetPasswordCommand
 */
export class ResetPasswordHandler
  implements ICommandHandler<ResetPasswordCommand, PasswordChangeDTO>
{
  readonly handlesCommand = 'auth.reset_password'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly resetTokenRepository: IPasswordResetTokenRepository,
    private readonly credentialsRepository: ICredentialsRepository,
    private readonly passwordService: IPasswordService
  ) {}

  async execute(
    command: ResetPasswordCommand
  ): Promise<Result<PasswordChangeDTO, ApplicationError>> {
    // 1. Find the reset token
    const resetToken = await this.resetTokenRepository.findByToken(command.token)
    if (!resetToken) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new InvalidPasswordResetTokenError().message
        )
      )
    }

    // 2. Check if token is expired
    if (new Date() > resetToken.expiresAt) {
      await this.resetTokenRepository.markAsUsed(command.token)
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new PasswordResetExpiredError().message
        )
      )
    }

    // 3. Check if token is already used
    if (resetToken.used) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Password reset token has already been used'
        )
      )
    }

    // 4. Validate new password
    const passwordResult = Password.create(command.newPassword)
    if (!Result.isOk(passwordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          passwordResult.error.message
        )
      )
    }

    // 5. Find the user
    const { UserId } = await import('@/domain/user/value-objects')
    const userId = UserId.fromTrusted(resetToken.userId)
    const userResult = await this.userRepository.findById(userId)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    const user = userResult.value

    // 6. Hash the new password
    const hashedPassword = await this.passwordService.hash(command.newPassword)

    // 7. Update password in credentials store
    await this.credentialsRepository.updatePassword(user.id.value, hashedPassword)

    // 8. Mark reset token as used
    await this.resetTokenRepository.markAsUsed(command.token)

    // 9. Revoke all existing sessions
    const deleteResult = await this.sessionRepository.deleteAllByUserId(
      user.id.value
    )
    const sessionsRevoked = Result.isOk(deleteResult) ? deleteResult.value : 0

    return Result.ok({
      success: true,
      message: 'Password has been reset successfully',
      sessionRevoked: sessionsRevoked > 0,
    })
  }
}
