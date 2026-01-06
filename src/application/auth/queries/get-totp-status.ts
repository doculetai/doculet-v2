/**
 * Get TOTP Status Query
 *
 * Retrieves the TOTP (Two-Factor Authentication) status for a user.
 * Used to check if 2FA is enabled and retrieve related settings.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IUserRepository } from '@/domain/user/repositories'
import type { TotpStatusDTO } from '../dto/auth-dto'

/**
 * Repository interface for backup codes
 */
export interface IBackupCodesQueryRepository {
  /**
   * Count remaining unused backup codes for a user
   */
  countRemainingByUserId(userId: string): Promise<number>
}

/**
 * Repository interface for TOTP secrets
 */
export interface ITotpSecretQueryRepository {
  /**
   * Get TOTP secret info for a user (enabled at timestamp)
   */
  findByUserId(userId: string): Promise<{ enabledAt: Date } | null>
}

/**
 * Query to get TOTP status for a user
 */
export class GetTotpStatusQuery extends BaseQuery<TotpStatusDTO> {
  readonly queryType = 'auth.getTotpStatus'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetTotpStatusQuery
 *
 * Retrieves TOTP status including enabled state, method, and backup codes remaining.
 */
export class GetTotpStatusHandler
  implements IQueryHandler<GetTotpStatusQuery, TotpStatusDTO>
{
  readonly handlesQuery = 'auth.getTotpStatus'

  constructor(
    private readonly userRepository: IUserRepository,
    private readonly totpSecretRepository: ITotpSecretQueryRepository,
    private readonly backupCodesRepository: IBackupCodesQueryRepository
  ) {}

  /**
   * Execute the query to get TOTP status
   *
   * @param query - The query containing the user ID
   * @returns The TOTP status DTO, or an error
   */
  async execute(query: GetTotpStatusQuery): Promise<Result<TotpStatusDTO, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(query.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Find the user
    const userResult = await this.userRepository.findById(userIdResult.value)
    if (!Result.isOk(userResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `User not found: ${query.userId}`
        )
      )
    }

    const user = userResult.value
    const has2FA = user.has2FA
    const twoFactorMethod = user.preferences.twoFactorMethod

    // 3. If 2FA is not enabled, return early
    if (!has2FA) {
      const statusDTO: TotpStatusDTO = {
        enabled: false,
      }
      return Result.ok(statusDTO)
    }

    // 4. Get TOTP secret info for enabledAt timestamp
    const totpSecret = await this.totpSecretRepository.findByUserId(query.userId)

    // 5. Count remaining backup codes
    const backupCodesRemaining = await this.backupCodesRepository.countRemainingByUserId(query.userId)

    // 6. Build and return the status DTO
    const statusDTO: TotpStatusDTO = {
      enabled: true,
      enabledAt: totpSecret?.enabledAt,
      method: twoFactorMethod,
      backupCodesRemaining,
    }

    return Result.ok(statusDTO)
  }
}
