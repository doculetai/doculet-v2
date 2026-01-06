/**
 * Get Bank Statements Query
 *
 * Retrieves bank statements for an account with optional date filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankStatementDTO } from '../dto'
import { mapStatementToDTO } from './mappers'

/**
 * Query to get bank statements
 */
export class GetBankStatementsQuery extends BaseQuery<BankStatementDTO[]> {
  readonly queryType = 'banking.getStatements'

  constructor(
    readonly bankAccountId: string,
    readonly userId: string, // For authorization
    readonly startDate?: Date,
    readonly endDate?: Date,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetBankStatementsQuery
 */
export class GetBankStatementsHandler
  implements IQueryHandler<GetBankStatementsQuery, BankStatementDTO[]>
{
  readonly handlesQuery = 'banking.getStatements'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetBankStatementsQuery
  ): Promise<Result<BankStatementDTO[], ApplicationError>> {
    // 1. Validate bank account ID
    if (!BankAccountId.isValid(query.bankAccountId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid bank account ID format'
        )
      )
    }

    const bankAccountId = BankAccountId.fromString(query.bankAccountId)

    // 2. Load account
    const accountResult = await this.repository.findById(bankAccountId)
    if (!Result.isOk(accountResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Bank account not found: ${query.bankAccountId}`
        )
      )
    }

    const account = accountResult.value

    // 3. Authorization check
    if (account.userId.value !== query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to view statements for this account'
        )
      )
    }

    // 4. Filter statements by date range if provided
    let statements = [...account.statements]
    if (query.startDate && query.endDate) {
      statements = account.getStatementsInRange(query.startDate, query.endDate)
    } else if (query.startDate) {
      const startDate = query.startDate
      statements = statements.filter((s) => s.endDate >= startDate)
    } else if (query.endDate) {
      const endDate = query.endDate
      statements = statements.filter((s) => s.startDate <= endDate)
    }

    // 5. Map to DTOs
    return Result.ok(statements.map(mapStatementToDTO))
  }
}
