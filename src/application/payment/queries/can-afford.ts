/**
 * Can Afford Query
 *
 * Checks if a user can afford an operation.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Affordability check result
 */
export interface CanAffordResult {
  canAfford: boolean
  availableKobo: number
  requestedKobo: number
  shortfallKobo: number
}

/**
 * Query to check affordability
 */
export class CanAffordQuery extends BaseQuery<CanAffordResult> {
  readonly queryType = 'wallet.canAfford'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CanAffordQuery
 */
export class CanAffordHandler
  implements IQueryHandler<CanAffordQuery, CanAffordResult>
{
  readonly handlesQuery = 'wallet.canAfford'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: CanAffordQuery
  ): Promise<Result<CanAffordResult, ApplicationError>> {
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
    const canAfford = wallet.canAfford(query.amountKobo)
    const availableKobo = wallet.availableBalance.kobo
    const shortfall = canAfford ? 0 : query.amountKobo - availableKobo

    return Result.ok({
      canAfford,
      availableKobo,
      requestedKobo: query.amountKobo,
      shortfallKobo: shortfall,
    })
  }
}
