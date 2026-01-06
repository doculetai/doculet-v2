/**
 * Get Wallet By User ID Query
 *
 * Retrieves a user's wallet details.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { WalletDTO } from '../dto'
import { mapWalletToDTO } from './wallet-mappers'

/**
 * Query to get wallet by user ID
 */
export class GetWalletByUserIdQuery extends BaseQuery<WalletDTO> {
  readonly queryType = 'wallet.getByUserId'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetWalletByUserIdQuery
 */
export class GetWalletByUserIdHandler
  implements IQueryHandler<GetWalletByUserIdQuery, WalletDTO>
{
  readonly handlesQuery = 'wallet.getByUserId'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetWalletByUserIdQuery
  ): Promise<Result<WalletDTO, ApplicationError>> {
    const walletResult = await this.repository.findByUserId(query.userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${query.userId}`
        )
      )
    }

    return Result.ok(mapWalletToDTO(walletResult.value))
  }
}
