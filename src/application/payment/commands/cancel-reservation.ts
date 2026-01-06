/**
 * Cancel Reservation Command
 *
 * Cancels a credit reservation (returns reserved to available).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to cancel a reservation
 */
export class CancelReservationCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.cancelReservation'

  constructor(
    readonly userId: string,
    readonly reservationId: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CancelReservationCommand
 */
export class CancelReservationHandler
  implements ICommandHandler<CancelReservationCommand, void>
{
  readonly handlesCommand = 'wallet.cancelReservation'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: CancelReservationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Load wallet
    const walletResult = await this.repository.findByUserId(command.userId)
    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Wallet not found for user: ${command.userId}`
        )
      )
    }

    const wallet = walletResult.value

    // 2. Cancel reservation (domain operation)
    const cancelResult = wallet.cancelReservation(
      command.reservationId,
      command.reason
    )
    if (!Result.isOk(cancelResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot cancel reservation: ${cancelResult.error.message}`
        )
      )
    }

    // 3. Save changes
    const updateResult = await this.repository.update(wallet)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update wallet: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
