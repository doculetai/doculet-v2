/**
 * Link Bank Account Command
 *
 * Links a new bank account via Mono.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { BankAccount } from '@/domain/banking/aggregates/bank-account'
import { MonoAccountId } from '@/domain/banking/value-objects/mono-account-id'
import { BankCode } from '@/domain/banking/value-objects/bank-code'
import { MaskedAccountNumber } from '@/domain/banking/value-objects/masked-account-number'
import { AccountBalance } from '@/domain/banking/value-objects/account-balance'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

export interface BalanceInput {
  amount: number
  currency: string
  availableBalance?: number
  ledgerBalance?: number
}

/**
 * Command to link a new bank account
 */
export class LinkBankAccountCommand extends BaseCommand<string> {
  readonly commandType = 'banking.linkAccount'

  constructor(
    readonly userId: string,
    readonly monoAccountId: string,
    readonly accountName: string,
    readonly accountNumber: string,
    readonly bankName: string,
    readonly bankCode: string,
    readonly accountType: string,
    readonly currency: string,
    readonly balance?: BalanceInput,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for LinkBankAccountCommand
 */
export class LinkBankAccountHandler
  implements ICommandHandler<LinkBankAccountCommand, string>
{
  readonly handlesCommand = 'banking.linkAccount'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: LinkBankAccountCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate user ID
    if (!command.userId || typeof command.userId !== 'string') {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Validate and create Mono account ID
    const monoIdResult = MonoAccountId.create(command.monoAccountId)
    if (!Result.isOk(monoIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid Mono account ID: ${monoIdResult.error.message}`
        )
      )
    }

    // 3. Check if account already linked
    const existingAccount = await this.repository.existsByMonoAccountId(
      monoIdResult.value,
      command.userId
    )
    if (existingAccount) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'This bank account is already linked'
        )
      )
    }

    // 4. Validate and create bank code
    const bankCodeResult = BankCode.create(command.bankCode)
    if (!Result.isOk(bankCodeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid bank code: ${bankCodeResult.error.message}`
        )
      )
    }

    // 5. Create masked account number
    const accountNumberResult = MaskedAccountNumber.fromFullNumber(command.accountNumber)
    if (!Result.isOk(accountNumberResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid account number: ${accountNumberResult.error.message}`
        )
      )
    }

    // 6. Create balance if provided
    let balance: AccountBalance | undefined
    if (command.balance) {
      const balanceResult = AccountBalance.create({
        amount: command.balance.amount,
        currency: command.balance.currency,
        availableBalance: command.balance.availableBalance,
        ledgerBalance: command.balance.ledgerBalance,
      })
      if (!Result.isOk(balanceResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid balance: ${balanceResult.error.message}`
          )
        )
      }
      balance = balanceResult.value
    }

    // 7. Create the bank account aggregate
    const accountResult = BankAccount.create({
      userId: UserId.fromString(command.userId),
      monoAccountId: monoIdResult.value,
      accountName: command.accountName,
      accountNumberMasked: accountNumberResult.value,
      bankName: command.bankName,
      bankCode: bankCodeResult.value,
      accountType: command.accountType,
      currency: command.currency,
      balance,
    })

    if (!Result.isOk(accountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          accountResult.error.message
        )
      )
    }

    // 8. Save the account
    const saveResult = await this.repository.save(accountResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(accountResult.value.id.value)
  }
}
