/**
 * Get Bank Account Stats Query
 *
 * Retrieves statistics about a user's bank accounts.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'
import type { BankAccountStatsDTO } from '../dto'

/**
 * Query to get bank account statistics
 */
export class GetBankAccountStatsQuery extends BaseQuery<BankAccountStatsDTO> {
  readonly queryType = 'banking.getStats'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetBankAccountStatsQuery
 */
export class GetBankAccountStatsHandler
  implements IQueryHandler<GetBankAccountStatsQuery, BankAccountStatsDTO>
{
  readonly handlesQuery = 'banking.getStats'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetBankAccountStatsQuery
  ): Promise<Result<BankAccountStatsDTO, ApplicationError>> {
    const stats = await this.repository.getStatsByUser(query.userId)

    return Result.ok({
      total: stats.total,
      active: stats.active,
      disconnected: stats.disconnected,
      needsReauth: stats.needsReauth,
      error: stats.total - stats.active - stats.disconnected - stats.needsReauth,
      totalStatements: stats.totalStatements,
    })
  }
}
