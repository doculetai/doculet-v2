/**
 * Get Wallet Balance Query
 *
 * Quick lookup for user's wallet balance.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { CreditAmountDTO } from '../dto'

/**
 * Balance result
 */
export interface WalletBalanceDTO {
  available: CreditAmountDTO
  reserved: CreditAmountDTO
  total: CreditAmountDTO
}

/**
 * Query to get wallet balance
 */
export class GetWalletBalanceQuery extends BaseQuery<WalletBalanceDTO> {
  readonly queryType = 'wallet.getBalance'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetWalletBalanceQuery
 */
export class GetWalletBalanceHandler
  implements IQueryHandler<GetWalletBalanceQuery, WalletBalanceDTO>
{
  readonly handlesQuery = 'wallet.getBalance'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetWalletBalanceQuery
  ): Promise<Result<WalletBalanceDTO, ApplicationError>> {
    const balanceResult = await this.repository.getBalanceByUserId(query.userId)
    if (!Result.isOk(balanceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${query.userId}`
        )
      )
    }

    const balance = balanceResult.value

    return Result.ok({
      available: {
        kobo: balance.available,
        naira: balance.available / 100,
        credits: balance.available / 100,
        formatted: `₦${(balance.available / 100).toLocaleString()}`,
      },
      reserved: {
        kobo: balance.reserved,
        naira: balance.reserved / 100,
        credits: balance.reserved / 100,
        formatted: `₦${(balance.reserved / 100).toLocaleString()}`,
      },
      total: {
        kobo: balance.total,
        naira: balance.total / 100,
        credits: balance.total / 100,
        formatted: `₦${(balance.total / 100).toLocaleString()}`,
      },
    })
  }
}
