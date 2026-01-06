/**
 * Get Active Bank Accounts Query
 *
 * Retrieves all active bank accounts for a user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankAccountSummaryDTO } from '../dto'
import { mapBankAccountToSummary } from './mappers'

/**
 * Query to get user's active bank accounts
 */
export class GetActiveBankAccountsQuery extends BaseQuery<BankAccountSummaryDTO[]> {
  readonly queryType = 'banking.getActiveAccounts'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetActiveBankAccountsQuery
 */
export class GetActiveBankAccountsHandler
  implements IQueryHandler<GetActiveBankAccountsQuery, BankAccountSummaryDTO[]>
{
  readonly handlesQuery = 'banking.getActiveAccounts'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetActiveBankAccountsQuery
  ): Promise<Result<BankAccountSummaryDTO[], ApplicationError>> {
    const accounts = await this.repository.findActiveByUserId(query.userId)

    return Result.ok(accounts.map(mapBankAccountToSummary))
  }
}
