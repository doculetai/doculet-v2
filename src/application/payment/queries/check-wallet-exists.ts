/**
 * Check Wallet Exists Query
 *
 * Checks if a user has a wallet.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Existence check result
 */
export interface WalletExistsResult {
  exists: boolean
}

/**
 * Query to check if wallet exists
 */
export class CheckWalletExistsQuery extends BaseQuery<WalletExistsResult> {
  readonly queryType = 'wallet.checkExists'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CheckWalletExistsQuery
 */
export class CheckWalletExistsHandler
  implements IQueryHandler<CheckWalletExistsQuery, WalletExistsResult>
{
  readonly handlesQuery = 'wallet.checkExists'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: CheckWalletExistsQuery
  ): Promise<Result<WalletExistsResult, ApplicationError>> {
    const exists = await this.repository.existsByUserId(query.userId)

    return Result.ok({ exists })
  }
}
