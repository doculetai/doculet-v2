/**
 * Create Wallet Command
 *
 * Creates a new wallet for a user.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Wallet } from '@/domain/payment/aggregates/wallet'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

/**
 * Command to create a new wallet
 */
export class CreateWalletCommand extends BaseCommand<string> {
  readonly commandType = 'wallet.create'

  constructor(
    readonly userId: string,
    readonly initialBalanceKobo?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateWalletCommand
 */
export class CreateWalletHandler
  implements ICommandHandler<CreateWalletCommand, string>
{
  readonly handlesCommand = 'wallet.create'

  constructor(private readonly repository: IWalletRepository) {}

  async execute(
    command: CreateWalletCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Check if user already has a wallet
    const exists = await this.repository.existsByUserId(command.userId)
    if (exists) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'User already has a wallet'
        )
      )
    }

    // 2. Validate user ID
    if (!UserId.isValid(command.userId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    const userId = UserId.fromString(command.userId)

    // 3. Create wallet
    const walletResult = Wallet.create({
      userId,
      initialBalanceKobo: command.initialBalanceKobo,
    })

    if (!Result.isOk(walletResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Cannot create wallet: ${walletResult.error.message}`
        )
      )
    }

    // 4. Save wallet
    const saveResult = await this.repository.save(walletResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to save wallet: ${saveResult.error.message}`
        )
      )
    }

    return Result.ok(walletResult.value.id.value)
  }
}
