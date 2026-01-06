/**
 * Get Wallet Reservations Query
 *
 * Retrieves active credit reservations for a user's wallet.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'
import type { CreditReservationDTO } from '../dto'
import { mapCreditReservationToDTO } from './wallet-mappers'

/**
 * Query to get wallet reservations
 */
export class GetWalletReservationsQuery extends BaseQuery<CreditReservationDTO[]> {
  readonly queryType = 'wallet.getReservations'

  constructor(
    readonly userId: string,
    readonly activeOnly?: boolean,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetWalletReservationsQuery
 */
export class GetWalletReservationsHandler
  implements IQueryHandler<GetWalletReservationsQuery, CreditReservationDTO[]>
{
  readonly handlesQuery = 'wallet.getReservations'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    query: GetWalletReservationsQuery
  ): Promise<Result<CreditReservationDTO[], ApplicationError>> {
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
    const reservations =
      query.activeOnly !== false
        ? wallet.activeReservations
        : wallet.reservations

    return Result.ok(reservations.map(mapCreditReservationToDTO))
  }
}
