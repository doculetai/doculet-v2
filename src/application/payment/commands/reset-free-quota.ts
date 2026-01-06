/**
 * Reset Free Quota Command
 *
 * Resets the user's free verification quota (new billing period).
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to reset free verification quota
 */
export class ResetFreeQuotaCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.resetFreeQuota'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ResetFreeQuotaCommand
 */
export class ResetFreeQuotaHandler
  implements ICommandHandler<ResetFreeQuotaCommand, void>
{
  readonly handlesCommand = 'wallet.resetFreeQuota'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: ResetFreeQuotaCommand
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

    // 2. Reset quota (domain operation)
    wallet.resetFreeVerificationQuota()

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
