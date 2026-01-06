/**
 * Get Frozen Wallets Query
 *
 * Retrieves frozen wallets (admin review).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { WalletDTO } from '../dto'
import { mapWalletToDTO } from './wallet-mappers'

/**
 * Query to get frozen wallets
 */
export class GetFrozenWalletsQuery extends BaseQuery<WalletDTO[]> {
  readonly queryType = 'wallet.getFrozen'

  constructor(
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetFrozenWalletsQuery
 */
export class GetFrozenWalletsHandler
  implements IQueryHandler<GetFrozenWalletsQuery, WalletDTO[]>
{
  readonly handlesQuery = 'wallet.getFrozen'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetFrozenWalletsQuery
  ): Promise<Result<WalletDTO[], ApplicationError>> {
    const wallets = await this.repository.findFrozen(query.limit ?? 100)

    return Result.ok(wallets.map(mapWalletToDTO))
  }
}
