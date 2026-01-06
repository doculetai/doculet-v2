/**
 * Get Wallet Stats Query
 *
 * Retrieves aggregate wallet statistics (admin).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Wallet stats DTO
 */
export interface WalletStatsDTO {
  totalWallets: number
  activeWallets: number
  frozenWallets: number
  totalBalance: {
    kobo: number
    naira: number
    formatted: string
  }
  totalReserved: {
    kobo: number
    naira: number
    formatted: string
  }
  averageBalance: {
    kobo: number
    naira: number
    formatted: string
  }
}

/**
 * Query to get wallet statistics
 */
export class GetWalletStatsQuery extends BaseQuery<WalletStatsDTO> {
  readonly queryType = 'wallet.getStats'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for GetWalletStatsQuery
 */
export class GetWalletStatsHandler
  implements IQueryHandler<GetWalletStatsQuery, WalletStatsDTO>
{
  readonly handlesQuery = 'wallet.getStats'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    _query: GetWalletStatsQuery
  ): Promise<Result<WalletStatsDTO, ApplicationError>> {
    const stats = await this.repository.getStats()

    return Result.ok({
      totalWallets: stats.totalWallets,
      activeWallets: stats.activeWallets,
      frozenWallets: stats.frozenWallets,
      totalBalance: {
        kobo: stats.totalBalanceKobo,
        naira: stats.totalBalanceKobo / 100,
        formatted: `₦${(stats.totalBalanceKobo / 100).toLocaleString()}`,
      },
      totalReserved: {
        kobo: stats.totalReservedKobo,
        naira: stats.totalReservedKobo / 100,
        formatted: `₦${(stats.totalReservedKobo / 100).toLocaleString()}`,
      },
      averageBalance: {
        kobo: stats.averageBalanceKobo,
        naira: stats.averageBalanceKobo / 100,
        formatted: `₦${(stats.averageBalanceKobo / 100).toLocaleString()}`,
      },
    })
  }
}
