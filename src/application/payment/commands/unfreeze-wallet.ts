/**
 * Unfreeze Wallet Command
 *
 * Unfreezes a frozen wallet (resumes operations).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to unfreeze a wallet
 */
export class UnfreezeWalletCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.unfreeze'

  constructor(
    readonly userId: string,
    readonly unfrozenBy?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UnfreezeWalletCommand
 */
export class UnfreezeWalletHandler
  implements ICommandHandler<UnfreezeWalletCommand, void>
{
  readonly handlesCommand = 'wallet.unfreeze'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: UnfreezeWalletCommand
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

    // 2. Unfreeze wallet (domain operation)
    const unfreezeResult = wallet.unfreeze(command.unfrozenBy)
    if (!Result.isOk(unfreezeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot unfreeze wallet: ${unfreezeResult.error.message}`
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
