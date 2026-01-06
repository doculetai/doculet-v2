/**
 * Fund Wallet Command
 *
 * Adds credits to a user's wallet.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to fund a wallet
 */
export class FundWalletCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.fund'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly source: string,
    readonly transactionId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FundWalletCommand
 */
export class FundWalletHandler
  implements ICommandHandler<FundWalletCommand, void>
{
  readonly handlesCommand = 'wallet.fund'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: FundWalletCommand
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

    // 2. Fund wallet (domain operation)
    const fundResult = wallet.fundWallet(
      command.amountKobo,
      command.source,
      command.transactionId
    )
    if (!Result.isOk(fundResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot fund wallet: ${fundResult.error.message}`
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
