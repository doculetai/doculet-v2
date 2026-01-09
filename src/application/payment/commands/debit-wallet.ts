/**
 * Debit Wallet Command
 *
 * Deducts credits from a user's wallet directly.
 * Includes retry logic for concurrent modification conflicts.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { TransactionTypeValue } from '@/domain/payment/value-objects/transaction-type'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

const MAX_RETRIES = 3
const RETRY_DELAY_MS = 100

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
    let lastError: ApplicationError | null = null

    // Retry loop for handling optimistic locking conflicts
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const result = await this.attemptDebit(command)

      if (Result.isOk(result)) {
        return result
      }

      // Check if this is a concurrent modification error (optimistic lock failure)
      const isConcurrencyError = result.error.message.includes('modified by another operation')

      if (!isConcurrencyError) {
        // Not a concurrency error, don't retry
        return result
      }

      lastError = result.error

      // Wait before retrying (exponential backoff)
      if (attempt < MAX_RETRIES - 1) {
        await this.delay(RETRY_DELAY_MS * Math.pow(2, attempt))
      }
    }

    // All retries exhausted
    return Result.fail(
      new ApplicationError(
        AppErrorCodes.CONFLICT,
        `Failed to debit wallet after ${MAX_RETRIES} attempts due to concurrent modifications. Please try again.`,
        lastError ?? undefined
      )
    )
  }

  private async attemptDebit(
    command: DebitWalletCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Load wallet (fresh read on each attempt)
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

    // 3. Save changes (optimistic locking will detect concurrent modifications)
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

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
