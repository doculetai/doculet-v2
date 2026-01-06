/**
 * Complete Reservation Command
 *
 * Completes a credit reservation (converts reserved to spent).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to complete a reservation
 */
export class CompleteReservationCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.completeReservation'

  constructor(
    readonly userId: string,
    readonly reservationId: string,
    readonly transactionId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CompleteReservationCommand
 */
export class CompleteReservationHandler
  implements ICommandHandler<CompleteReservationCommand, void>
{
  readonly handlesCommand = 'wallet.completeReservation'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: CompleteReservationCommand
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

    // 2. Complete reservation (domain operation)
    const completeResult = wallet.completeReservation(
      command.reservationId,
      command.transactionId
    )
    if (!Result.isOk(completeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot complete reservation: ${completeResult.error.message}`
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
