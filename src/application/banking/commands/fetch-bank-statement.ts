/**
 * Fetch Bank Statement Command
 *
 * Adds a fetched bank statement to the account.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import { BankStatement } from '@/domain/banking/entities/bank-statement'
import { StatementTransaction, type TransactionCategory } from '@/domain/banking/entities/statement-transaction'
import { Money, type Currency } from '@/domain/shared/value-objects/money'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Transaction input for creating statement transactions
 */
export interface TransactionInput {
  reference?: string
  type: 'credit' | 'debit'
  amount: number
  currency: string
  narration: string
  date: Date
  category?: TransactionCategory
  balance?: number
}

/**
 * Command to add a fetched bank statement
 */
export class FetchBankStatementCommand extends BaseCommand<string> {
  readonly commandType = 'banking.fetchStatement'

  constructor(
    readonly bankAccountId: string,
    readonly startDate: Date,
    readonly endDate: Date,
    readonly transactions: TransactionInput[],
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for FetchBankStatementCommand
 */
export class FetchBankStatementHandler
  implements ICommandHandler<FetchBankStatementCommand, string>
{
  readonly handlesCommand = 'banking.fetchStatement'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    command: FetchBankStatementCommand
  ): Promise<Result<string, ApplicationError>> {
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

    // 3. Check if account can fetch
    if (!account.canFetch) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot fetch statement: account status is ${account.status.value}`
        )
      )
    }

    // 4. Create statement transactions
    const statementTransactions: StatementTransaction[] = []
    const currency = account.currency as Currency

    for (const txInput of command.transactions) {
      const amountResult = Money.fromAmount(
        Math.abs(txInput.amount),
        currency
      )
      if (!Result.isOk(amountResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid transaction amount: ${amountResult.error.message}`
          )
        )
      }

      let balanceMoney: Money | undefined
      if (txInput.balance !== undefined) {
        const balanceResult = Money.fromAmount(txInput.balance, currency)
        if (Result.isOk(balanceResult)) {
          balanceMoney = balanceResult.value
        }
      }

      // StatementTransaction.create returns entity directly, not Result
      const transaction = StatementTransaction.create({
        type: txInput.type,
        amount: amountResult.value,
        narration: txInput.narration,
        date: txInput.date,
        category: txInput.category,
        reference: txInput.reference,
        balance: balanceMoney,
      })

      statementTransactions.push(transaction)
    }

    // 5. Calculate opening and closing balances from transactions
    const openingBalanceResult = Money.fromAmount(0, currency)
    const closingBalanceResult = Money.fromAmount(0, currency)
    if (!Result.isOk(openingBalanceResult) || !Result.isOk(closingBalanceResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Failed to create balance amounts'
        )
      )
    }

    // BankStatement.create returns entity directly, not Result
    const statement = BankStatement.create({
      accountId: command.bankAccountId,
      startDate: command.startDate,
      endDate: command.endDate,
      openingBalance: openingBalanceResult.value,
      closingBalance: closingBalanceResult.value,
      transactions: statementTransactions,
      currency: currency,
    })

    // 6. Add statement to account (domain operation)
    const addResult = account.addStatement(statement)
    if (!Result.isOk(addResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          `Cannot add statement: ${addResult.error.message}`
        )
      )
    }

    // 7. Save changes
    const updateResult = await this.repository.update(account)
    if (!Result.isOk(updateResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          `Failed to update account: ${updateResult.error.message}`
        )
      )
    }

    return Result.ok(statement.id.value)
  }
}
