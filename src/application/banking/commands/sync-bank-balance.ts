/**
 * Sync Bank Balance Command
 *
 * Updates the account balance from Mono.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import { AccountBalance } from '@/domain/banking/value-objects/account-balance'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Command to sync bank account balance
 */
export class SyncBankBalanceCommand extends BaseCommand<void> {
  readonly commandType = 'banking.syncBalance'

  constructor(
    readonly bankAccountId: string,
    readonly amount: number,
    readonly currency: string,
    readonly availableBalance?: number,
    readonly ledgerBalance?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SyncBankBalanceCommand
 */
export class SyncBankBalanceHandler
  implements ICommandHandler<SyncBankBalanceCommand, void>
{
  readonly handlesCommand = 'banking.syncBalance'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: SyncBankBalanceCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate bank account ID
    if (!BankAccountId.isValid(command.bankAccountId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid bank account ID format'
        )
      )
    }

    const bankAccountId = BankAccountId.fromString(command.bankAccountId)

    // 2. Load account
    const accountResult = await this.repository.findById(bankAccountId)
    if (!Result.isOk(accountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Bank account not found: ${command.bankAccountId}`
        )
      )
    }
    const account = accountResult.value

    // 3. Create balance
    const balanceResult = AccountBalance.create({
      amount: command.amount,
      currency: command.currency,
      availableBalance: command.availableBalance,
      ledgerBalance: command.ledgerBalance,
    })
    if (!Result.isOk(balanceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid balance: ${balanceResult.error.message}`
        )
      )
    }

    // 4. Sync balance (domain operation - returns void)
    account.syncBalance(balanceResult.value)

    // 5. Save changes
    const updateResult = await this.repository.update(account)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update account: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(undefined)
  }
}
