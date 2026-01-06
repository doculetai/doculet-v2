/**
 * Freeze Wallet Command
 *
 * Freezes a user's wallet (suspends all operations).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to freeze a wallet
 */
export class FreezeWalletCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.freeze'

  constructor(
    readonly userId: string,
    readonly reason: string,
    readonly frozenBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FreezeWalletCommand
 */
export class FreezeWalletHandler
  implements ICommandHandler<FreezeWalletCommand, void>
{
  readonly handlesCommand = 'wallet.freeze'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: FreezeWalletCommand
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

    // 2. Freeze wallet (domain operation)
    const freezeResult = wallet.freeze(command.reason, command.frozenBy)
    if (!Result.isOk(freezeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot freeze wallet: ${freezeResult.error.message}`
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
