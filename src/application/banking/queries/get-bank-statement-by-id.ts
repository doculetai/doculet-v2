/**
 * Get Bank Statement By ID Query
 *
 * Retrieves a specific bank statement with all transactions.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import { BankStatementId } from '@/domain/banking/value-objects/bank-statement-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankStatementDTO } from '../dto'
import { mapStatementToDTO } from './mappers'

/**
 * Query to get specific bank statement
 */
export class GetBankStatementByIdQuery extends BaseQuery<BankStatementDTO> {
  readonly queryType = 'banking.getStatementById'

  constructor(
    readonly bankAccountId: string,
    readonly statementId: string,
    readonly userId: string, // For authorization
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetBankStatementByIdQuery
 */
export class GetBankStatementByIdHandler
  implements IQueryHandler<GetBankStatementByIdQuery, BankStatementDTO>
{
  readonly handlesQuery = 'banking.getStatementById'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetBankStatementByIdQuery
  ): Promise<Result<BankStatementDTO, ApplicationError>> {
    // 1. Validate IDs
    if (!BankAccountId.isValid(query.bankAccountId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid bank account ID format'
        )
      )
    }

    if (!BankStatementId.isValid(query.statementId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid statement ID format'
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

    // 4. Find statement
    const statement = account.statements.find(
      (s) => s.id.value === query.statementId
    )

    if (!statement) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Statement not found: ${query.statementId}`
        )
      )
    }

    // 5. Map to DTO
    return Result.ok(mapStatementToDTO(statement))
  }
}
