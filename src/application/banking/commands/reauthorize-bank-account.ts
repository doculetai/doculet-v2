/**
 * Reauthorize Bank Account Command
 *
 * Reauthorizes a bank account after user relinks.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Command to reauthorize a bank account
 */
export class ReauthorizeBankAccountCommand extends BaseCommand<void> {
  readonly commandType = 'banking.reauthorize'

  constructor(
    readonly bankAccountId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ReauthorizeBankAccountCommand
 */
export class ReauthorizeBankAccountHandler
  implements ICommandHandler<ReauthorizeBankAccountCommand, void>
{
  readonly handlesCommand = 'banking.reauthorize'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: ReauthorizeBankAccountCommand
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

    // 3. Check if needs reauth
    if (!account.needsReauth) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'Account does not need reauthorization'
        )
      )
    }

    // 4. Reauthorize (domain operation)
    const reauthResult = account.reauthorize()
    if (!Result.isOk(reauthResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot reauthorize: ${reauthResult.error.message}`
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
