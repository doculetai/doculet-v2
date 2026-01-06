/**
 * Mark Bank Account Error Command
 *
 * Marks a bank account as having an error.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Command to mark account as error
 */
export class MarkBankAccountErrorCommand extends BaseCommand<void> {
  readonly commandType = 'banking.markError'

  constructor(
    readonly bankAccountId: string,
    readonly errorReason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkBankAccountErrorCommand
 */
export class MarkBankAccountErrorHandler
  implements ICommandHandler<MarkBankAccountErrorCommand, void>
{
  readonly handlesCommand = 'banking.markError'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: MarkBankAccountErrorCommand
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

    // 3. Mark as error (domain operation)
    const markResult = account.markError()
    if (!Result.isOk(markResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark as error: ${markResult.error.message}`
        )
      )
    }

    // 4. Save changes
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
