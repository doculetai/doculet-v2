/**
 * Has Active Account Query
 *
 * Checks if a user has any active bank accounts.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Result of active account check
 */
export interface HasActiveAccountResult {
  hasActiveAccount: boolean
}

/**
 * Query to check if user has active bank account
 */
export class HasActiveAccountQuery extends BaseQuery<HasActiveAccountResult> {
  readonly queryType = 'banking.hasActiveAccount'

  constructor(
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for HasActiveAccountQuery
 */
export class HasActiveAccountHandler
  implements IQueryHandler<HasActiveAccountQuery, HasActiveAccountResult>
{
  readonly handlesQuery = 'banking.hasActiveAccount'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: HasActiveAccountQuery
  ): Promise<Result<HasActiveAccountResult, ApplicationError>> {
    const hasActiveAccount = await this.repository.hasActiveAccount(query.userId)

    return Result.ok({ hasActiveAccount })
  }
}
