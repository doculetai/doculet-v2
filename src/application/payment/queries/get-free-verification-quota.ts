/**
 * Get Free Verification Quota Query
 *
 * Retrieves the user's free verification quota details.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { FreeVerificationQuotaDTO } from '../dto'
import { mapFreeVerificationQuotaToDTO } from './wallet-mappers'

/**
 * Query to get free verification quota
 */
export class GetFreeVerificationQuotaQuery extends BaseQuery<FreeVerificationQuotaDTO> {
  readonly queryType = 'wallet.getFreeQuota'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetFreeVerificationQuotaQuery
 */
export class GetFreeVerificationQuotaHandler
  implements IQueryHandler<GetFreeVerificationQuotaQuery, FreeVerificationQuotaDTO>
{
  readonly handlesQuery = 'wallet.getFreeQuota'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetFreeVerificationQuotaQuery
  ): Promise<Result<FreeVerificationQuotaDTO, ApplicationError>> {
    const walletResult = await this.repository.findByUserId(query.userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${query.userId}`
        )
      )
    }

    return Result.ok(
      mapFreeVerificationQuotaToDTO(walletResult.value.freeVerificationQuota)
    )
  }
}
