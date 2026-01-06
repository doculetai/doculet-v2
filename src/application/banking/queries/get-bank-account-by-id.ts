/**
 * Get Bank Account By ID Query
 *
 * Retrieves detailed information about a specific bank account.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { BankAccountId } from '@/domain/banking/value-objects/bank-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankAccountDTO } from '../dto'
import { mapBankAccountToDTO } from './mappers'

/**
 * Query to get bank account by ID
 */
export class GetBankAccountByIdQuery extends BaseQuery<BankAccountDTO> {
  readonly queryType = 'banking.getById'

  constructor(
    readonly bankAccountId: string,
    readonly userId: string, // For authorization
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetBankAccountByIdQuery
 */
export class GetBankAccountByIdHandler
  implements IQueryHandler<GetBankAccountByIdQuery, BankAccountDTO>
{
  readonly handlesQuery = 'banking.getById'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetBankAccountByIdQuery
  ): Promise<Result<BankAccountDTO, ApplicationError>> {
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
          'Not authorized to view this account'
        )
      )
    }

    // 4. Map to DTO
    return Result.ok(mapBankAccountToDTO(account))
  }
}
