/**
 * Cancel Expired Reservations Command
 *
 * Batch command to cancel all expired reservations across wallets.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Result of cancellation batch
 */
export interface CancelExpiredResult {
  processedWallets: number
  cancelledReservations: number
}

/**
 * Command to cancel expired reservations
 */
export class CancelExpiredReservationsCommand extends BaseCommand<CancelExpiredResult> {
  readonly commandType = 'wallet.cancelExpiredReservations'

  constructor(correlationId?: string) {
    super(correlationId)
  }
}

/**
 * Handler for CancelExpiredReservationsCommand
 */
export class CancelExpiredReservationsHandler
  implements ICommandHandler<CancelExpiredReservationsCommand, CancelExpiredResult>
{
  readonly handlesCommand = 'wallet.cancelExpiredReservations'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    _command: CancelExpiredReservationsCommand
  ): Promise<Result<CancelExpiredResult, ApplicationError>> {
    // 1. Find wallets with expired reservations
    const wallets = await this.repository.findWithExpiredReservations()

    let cancelledReservations = 0

    // 2. Process each wallet
    for (const wallet of wallets) {
      const expiredCount = wallet.activeReservations.filter((r) =>
        r.isExpired()
      ).length

      // Cancel expired reservations (domain operation)
      wallet.cancelExpiredReservations()

      // Save changes
      const updateResult = await this.repository.update(wallet)
      if (!Result.isOk(updateResult)) {
        // Log error but continue processing other wallets
        console.error(
          `Failed to update wallet ${wallet.id.value}: ${updateResult.error.message}`
        )
        continue
      }

      cancelledReservations += expiredCount
    }

    return Result.ok({
      processedWallets: wallets.length,
      cancelledReservations,
    })
  }
}
