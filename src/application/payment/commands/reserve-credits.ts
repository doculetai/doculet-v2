/**
 * Reserve Credits Command
 *
 * Reserves credits for a pending operation.
 * Includes retry logic for concurrent modification conflicts.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { CreditReservationOperationType } from '@/domain/payment/entities/credit-reservation'
import type { IWalletRepository } from '@/domain/payment/repositories/wallet-repository'

const MAX_RETRIES = 3
const RETRY_DELAY_MS = 100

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
    let lastError: ApplicationError | null = null

    // Retry loop for handling optimistic locking conflicts
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      const result = await this.attemptReservation(command)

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
        `Failed to reserve credits after ${MAX_RETRIES} attempts due to concurrent modifications. Please try again.`,
        lastError ?? undefined
      )
    )
  }

  private async attemptReservation(
    command: ReserveCreditsCommand
  ): Promise<Result<string, ApplicationError>> {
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

    return Result.ok(reserveResult.value)
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
