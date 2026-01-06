/**
 * Can Verify Query
 *
 * Checks if a user can verify (free or paid).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Verification check result
 */
export interface CanVerifyResult {
  canProceed: boolean
  useFree: boolean
  freeRemaining: number
  creditBalance: number
  costKobo: number
}

/**
 * Query to check verification capability
 */
export class CanVerifyQuery extends BaseQuery<CanVerifyResult> {
  readonly queryType = 'wallet.canVerify'

  constructor(
    readonly userId: string,
    readonly costKobo: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CanVerifyQuery
 */
export class CanVerifyHandler
  implements IQueryHandler<CanVerifyQuery, CanVerifyResult>
{
  readonly handlesQuery = 'wallet.canVerify'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: CanVerifyQuery
  ): Promise<Result<CanVerifyResult, ApplicationError>> {
    const walletResult = await this.repository.findByUserId(query.userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${query.userId}`
        )
      )
    }

    const wallet = walletResult.value
    const verifyResult = wallet.canVerify(query.costKobo)

    return Result.ok({
      canProceed: verifyResult.canProceed,
      useFree: verifyResult.useFree,
      freeRemaining: wallet.freeVerificationsRemaining,
      creditBalance: wallet.availableBalance.kobo,
      costKobo: query.costKobo,
    })
  }
}
