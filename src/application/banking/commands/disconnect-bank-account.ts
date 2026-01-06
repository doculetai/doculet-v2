/**
 * Disconnect Bank Account Command
 *
 * Disconnects a user's bank account.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Command to disconnect a bank account
 */
export class DisconnectBankAccountCommand extends BaseCommand<void> {
  readonly commandType = 'banking.disconnect'

  constructor(
    readonly bankAccountId: string,
    readonly userId: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DisconnectBankAccountCommand
 */
export class DisconnectBankAccountHandler
  implements ICommandHandler<DisconnectBankAccountCommand, void>
{
  readonly handlesCommand = 'banking.disconnect'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: DisconnectBankAccountCommand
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

    // 3. Authorization check
    if (account.userId.value !== command.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to disconnect this account'
        )
      )
    }

    // 4. Disconnect (domain operation)
    const disconnectResult = account.disconnect(command.reason)
    if (!Result.isOk(disconnectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot disconnect account: ${disconnectResult.error.message}`
        )
      )
    }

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
