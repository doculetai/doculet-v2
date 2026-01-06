/**
 * Reserve Credits Command
 *
 * Reserves credits for a pending operation.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { CreditReservationOperationType } from '@/domain/payment/entities/credit-reservation'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to reserve credits
 */
export class ReserveCreditsCommand extends BaseCommand<string> {
  readonly commandType = 'wallet.reserveCredits'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly reason: string,
    readonly operationType: CreditReservationOperationType,
    readonly referenceId?: string,
    readonly expiryMinutes?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ReserveCreditsCommand
 */
export class ReserveCreditsHandler
  implements ICommandHandler<ReserveCreditsCommand, string>
{
  readonly handlesCommand = 'wallet.reserveCredits'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: ReserveCreditsCommand
  ): Promise<Result<string, ApplicationError>> {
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

    // 2. Reserve credits (domain operation)
    const reserveResult = wallet.reserveCredits(
      command.amountKobo,
      command.reason,
      command.operationType,
      command.referenceId,
      command.expiryMinutes
    )
    if (!Result.isOk(reserveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot reserve credits: ${reserveResult.error.message}`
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

    return Result.ok(reserveResult.value)
  }
}
