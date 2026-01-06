/**
 * Disable TOTP Command
 *
 * Disables TOTP (Two-Factor Authentication) for a user.
 * Requires password verification for security.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TotpNotEnabledError, InvalidCredentialsError } from '@/domain/auth/errors/auth-errors'
// TotpDisabledEvent is reserved for event sourcing integration
import type { IUserRepository } from '@/domain/user/repositories'
import type { ITotpSecretRepository, IBackupCodesRepository } from './enable-totp'
import type { IPasswordService } from './login'
import type { ICredentialsRepository } from './reset-password'

/**
 * Result of disabling TOTP
 */
export interface DisableTotpResultDTO {
  readonly success: boolean
  readonly message: string
}

/**
 * Disable TOTP command input
 */
export class DisableTotpCommand extends BaseCommand<DisableTotpResultDTO> {
  readonly commandType = 'auth.disable_totp'

  constructor(
    readonly userId: string,
    readonly password: string,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DisableTotpCommand
 */
export class DisableTotpHandler
  implements ICommandHandler<DisableTotpCommand, DisableTotpResultDTO>
{
  readonly handlesCommand = 'auth.disable_totp'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly totpSecretRepository: ITotpSecretRepository,
    private readonly backupCodesRepository: IBackupCodesRepository,
    private readonly credentialsRepository: ICredentialsRepository,
    private readonly passwordService: IPasswordService
  ) {}

  async execute(
    command: DisableTotpCommand
  ): Promise<Result<DisableTotpResultDTO, ApplicationError>> {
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

    // 2. Check if TOTP is enabled
    if (!user.has2FA) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          new TotpNotEnabledError().message
        )
      )
    }

    // 3. Verify password
    const passwordHash = await this.credentialsRepository.getPasswordHash(
      user.id.value
    )
    if (!passwordHash) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'No password set for this account'
        )
      )
    }

    const passwordValid = await this.passwordService.verify(
      command.password,
      passwordHash
    )
    if (!passwordValid) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          new InvalidCredentialsError('Invalid password').message
        )
      )
    }

    // 4. Delete TOTP secret
    await this.totpSecretRepository.delete(user.id.value)

    // 5. Delete backup codes
    await this.backupCodesRepository.deleteAll(user.id.value)

    // 6. Update user preferences
    user.updatePreferences({
      twoFactorEnabled: false,
      twoFactorMethod: undefined,
    })

    await this.userRepository.update(user)

    return Result.ok({
      success: true,
      message: 'Two-factor authentication has been disabled',
    })
  }
}
