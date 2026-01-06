/**
 * Get Accounts Needing Reauth Query
 *
 * Retrieves bank accounts that need reauthorization (for background processing).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankAccountSummaryDTO } from '../dto'
import { mapBankAccountToSummary } from './mappers'

/**
 * Query to get accounts needing reauthorization
 */
export class GetAccountsNeedingReauthQuery extends BaseQuery<BankAccountSummaryDTO[]> {
  readonly queryType = 'banking.getAccountsNeedingReauth'

  constructor(
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAccountsNeedingReauthQuery
 */
export class GetAccountsNeedingReauthHandler
  implements IQueryHandler<GetAccountsNeedingReauthQuery, BankAccountSummaryDTO[]>
{
  readonly handlesQuery = 'banking.getAccountsNeedingReauth'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetAccountsNeedingReauthQuery
  ): Promise<Result<BankAccountSummaryDTO[], ApplicationError>> {
    const accounts = await this.repository.findNeedingReauth(query.limit ?? 100)

    return Result.ok(accounts.map(mapBankAccountToSummary))
  }
}
