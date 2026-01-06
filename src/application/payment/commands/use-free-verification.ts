/**
 * Use Free Verification Command
 *
 * Uses one of the user's free verification quota.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to use a free verification
 */
export class UseFreeVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'wallet.useFreeVerification'

  constructor(
    readonly userId: string,
    readonly verificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for UseFreeVerificationCommand
 */
export class UseFreeVerificationHandler
  implements ICommandHandler<UseFreeVerificationCommand, void>
{
  readonly handlesCommand = 'wallet.useFreeVerification'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: UseFreeVerificationCommand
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

    // 2. Use free verification (domain operation)
    const useResult = wallet.useFreeVerification(command.verificationId)
    if (!Result.isOk(useResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot use free verification: ${useResult.error.message}`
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
