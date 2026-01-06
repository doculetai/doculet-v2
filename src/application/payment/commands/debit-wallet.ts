/**
 * Debit Wallet Command
 *
 * Deducts credits from a user's wallet directly.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { TransactionTypeValue } from '@/domain/payment/value-objects/transaction-type'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to debit a wallet
 */
export class DebitWalletCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.debit'

  constructor(
    readonly userId: string,
    readonly amountKobo: number,
    readonly reason: string,
    readonly transactionType: TransactionTypeValue,
    readonly transactionId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DebitWalletCommand
 */
export class DebitWalletHandler
  implements ICommandHandler<DebitWalletCommand, void>
{
  readonly handlesCommand = 'wallet.debit'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: DebitWalletCommand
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

    // 2. Debit wallet (domain operation)
    const debitResult = wallet.debitWallet(
      command.amountKobo,
      command.reason,
      command.transactionType,
      command.transactionId
    )
    if (!Result.isOk(debitResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot debit wallet: ${debitResult.error.message}`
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
