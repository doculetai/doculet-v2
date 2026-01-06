/**
 * Get Low Balance Wallets Query
 *
 * Retrieves wallets with low balance (for notifications/alerts).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { WalletSummaryDTO } from '../dto'
import { mapWalletToSummaryDTO } from './wallet-mappers'

/**
 * Query to get low balance wallets
 */
export class GetLowBalanceWalletsQuery extends BaseQuery<WalletSummaryDTO[]> {
  readonly queryType = 'wallet.getLowBalance'

  constructor(
    readonly thresholdKobo: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetLowBalanceWalletsQuery
 */
export class GetLowBalanceWalletsHandler
  implements IQueryHandler<GetLowBalanceWalletsQuery, WalletSummaryDTO[]>
{
  readonly handlesQuery = 'wallet.getLowBalance'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetLowBalanceWalletsQuery
  ): Promise<Result<WalletSummaryDTO[], ApplicationError>> {
    const wallets = await this.repository.findLowBalance(
      query.thresholdKobo,
      query.limit ?? 100
    )

    return Result.ok(wallets.map(mapWalletToSummaryDTO))
  }
}
