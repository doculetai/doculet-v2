/**
 * Mark Reauth Required Command
 *
 * Marks a bank account as requiring reauthorization.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Command to mark account as needing reauthorization
 */
export class MarkReauthRequiredCommand extends BaseCommand<void> {
  readonly commandType = 'banking.markReauthRequired'

  constructor(
    readonly bankAccountId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for MarkReauthRequiredCommand
 */
export class MarkReauthRequiredHandler
  implements ICommandHandler<MarkReauthRequiredCommand, void>
{
  readonly handlesCommand = 'banking.markReauthRequired'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: MarkReauthRequiredCommand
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

    // 3. Mark as needing reauth (domain operation)
    const markResult = account.markReauthRequired()
    if (!Result.isOk(markResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot mark as needing reauth: ${markResult.error.message}`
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
