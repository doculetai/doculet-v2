/**
 * Change Password Command
 *
 * Changes an authenticated user's password.
 * Requires current password verification.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Password } from '@/domain/auth/value-objects/password'
import { InvalidCredentialsError } from '@/domain/auth/errors/auth-errors'
// PasswordChangedEvent is reserved for event sourcing integration
import type { ISessionRepository } from '@/domain/auth/repositories'
import type { IUserRepository } from '@/domain/user/repositories'
import type { IPasswordService } from './login'
import type { ICredentialsRepository } from './reset-password'
import type { PasswordChangeDTO } from '../dto/auth-dto'

/**
 * Change password command input
 */
export class ChangePasswordCommand extends BaseCommand<PasswordChangeDTO> {
  readonly commandType = 'auth.change_password'

  constructor(
    readonly userId: string,
    readonly currentSessionId: string,
    readonly currentPassword: string,
    readonly newPassword: string,
    readonly revokeOtherSessions: boolean = true,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ChangePasswordCommand
 */
export class ChangePasswordHandler
  implements ICommandHandler<ChangePasswordCommand, PasswordChangeDTO>
{
  readonly handlesCommand = 'auth.change_password'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly sessionRepository: ISessionRepository,
    private readonly credentialsRepository: ICredentialsRepository,
    private readonly passwordService: IPasswordService
  ) {}

  async execute(
    command: ChangePasswordCommand
  ): Promise<Result<PasswordChangeDTO, ApplicationError>> {
    // 1. Find the user
    const { UserId } = await import('@/domain/user/value-objects')
    const userId = UserId.fromTrusted(command.userId)
    const userResult = await this.userRepository.findById(userId)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(AppErrorCodes.NOT_FOUND, 'User not found')
      )
    }

    const user = userResult.value

    // 2. Get current password hash
    const currentHash = await this.credentialsRepository.getPasswordHash(
      user.id.value
    )
    if (!currentHash) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No password set for this account'
        )
      )
    }

    // 3. Verify current password
    const passwordValid = await this.passwordService.verify(
      command.currentPassword,
      currentHash
    )
    if (!passwordValid) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          new InvalidCredentialsError('Current password is incorrect').message
        )
      )
    }

    // 4. Validate new password
    const newPasswordResult = Password.create(command.newPassword)
    if (!Result.isOk(newPasswordResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          newPasswordResult.error.message
        )
      )
    }

    // 5. Ensure new password is different from current
    const isSamePassword = await this.passwordService.verify(
      command.newPassword,
      currentHash
    )
    if (isSamePassword) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'New password must be different from current password'
        )
      )
    }

    // 6. Hash the new password
    const newHashedPassword = await this.passwordService.hash(command.newPassword)

    // 7. Update password in credentials store
    await this.credentialsRepository.updatePassword(user.id.value, newHashedPassword)

    // 8. Optionally revoke other sessions
    let sessionsRevoked = false
    if (command.revokeOtherSessions) {
      const sessionsResult = await this.sessionRepository.findActiveByUserId(
        user.id.value
      )
      if (Result.isOk(sessionsResult)) {
        for (const session of sessionsResult.value) {
          if (session.id.value !== command.currentSessionId) {
            session.revoke('security')
            await this.sessionRepository.save(session)
            sessionsRevoked = true
          }
        }
      }
    }

    return Result.ok({
      success: true,
      message: 'Password changed successfully',
      sessionRevoked: sessionsRevoked,
    })
  }
}
