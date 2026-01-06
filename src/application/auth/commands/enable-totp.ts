/**
 * Enable TOTP Command
 *
 * Sets up TOTP (Time-based One-Time Password) for a user.
 * Returns the secret and QR code URI for authenticator app setup.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { TotpSecret } from '@/domain/auth/value-objects/totp-secret'
import { TotpAlreadyEnabledError } from '@/domain/auth/errors/auth-errors'
// TotpEnabledEvent is reserved for event sourcing integration
import type { IUserRepository } from '@/domain/user/repositories'
import type { TotpSetupDTO } from '../dto/auth-dto'

/**
 * TOTP secret repository interface
 */
export interface ITotpSecretRepository {
  findByUserId(userId: string): Promise<TotpSecret | null>
  save(userId: string, secret: TotpSecret): Promise<void>
  delete(userId: string): Promise<void>
}

/**
 * Backup codes repository interface
 */
export interface IBackupCodesRepository {
  generate(userId: string, count?: number): Promise<string[]>
  findByUserId(userId: string): Promise<string[]>
  use(userId: string, code: string): Promise<boolean>
  countRemaining(userId: string): Promise<number>
  deleteAll(userId: string): Promise<void>
}

/**
 * Enable TOTP command input
 */
export class EnableTotpCommand extends BaseCommand<TotpSetupDTO> {
  readonly commandType = 'auth.enable_totp'

  constructor(
    readonly userId: string,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for EnableTotpCommand
 */
export class EnableTotpHandler
  implements ICommandHandler<EnableTotpCommand, TotpSetupDTO>
{
  readonly handlesCommand = 'auth.enable_totp'

  private readonly APP_NAME = 'Doculet'
  private readonly BACKUP_CODES_COUNT = 10

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly totpSecretRepository: ITotpSecretRepository,
    private readonly backupCodesRepository: IBackupCodesRepository
  ) {}

  async execute(
    command: EnableTotpCommand
  ): Promise<Result<TotpSetupDTO, ApplicationError>> {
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

    // 2. Check if TOTP is already enabled
    if (user.has2FA) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          new TotpAlreadyEnabledError().message
        )
      )
    }

    // 3. Check if there's an existing pending TOTP setup
    const existingSecret = await this.totpSecretRepository.findByUserId(
      user.id.value
    )
    if (existingSecret) {
      // Delete existing pending setup
      await this.totpSecretRepository.delete(user.id.value)
      await this.backupCodesRepository.deleteAll(user.id.value)
    }

    // 4. Generate new TOTP secret
    const secretResult = TotpSecret.generate(this.APP_NAME, user.email.value)
    if (!Result.isOk(secretResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APPLICATION_ERROR,
          secretResult.error.message
        )
      )
    }

    const totpSecret = secretResult.value

    // 5. Save the TOTP secret (pending verification)
    await this.totpSecretRepository.save(user.id.value, totpSecret)

    // 6. Generate backup codes
    const backupCodes = await this.backupCodesRepository.generate(
      user.id.value,
      this.BACKUP_CODES_COUNT
    )

    // 7. Generate QR code data URL (optional - can be done client-side)
    const qrCodeDataUrl = this.generateQrCodeDataUrl(totpSecret.totpUri)

    return Result.ok({
      secret: totpSecret.secret,
      totpUri: totpSecret.totpUri,
      qrCodeDataUrl,
      backupCodes,
      issuer: this.APP_NAME,
      accountName: user.email.value,
    })
  }

  /**
   * Generate a QR code data URL
   * Note: In production, use a proper QR code library
   */
  private generateQrCodeDataUrl(_totpUri: string): string | undefined {
    // QR code generation would typically be handled by a library like 'qrcode'
    // For now, return undefined and let the client generate the QR code
    return undefined
  }
}
