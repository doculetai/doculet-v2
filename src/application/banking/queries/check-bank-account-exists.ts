/**
 * Check Bank Account Exists Query
 *
 * Checks if a bank account exists for a user (by Mono account ID).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { MonoAccountId } from '@/domain/banking/value-objects/mono-account-id'
import type { IBankAccountRepository } from '@/domain/banking/repositories/bank-account-repository'

/**
 * Result of existence check
 */
export interface BankAccountExistsResult {
  exists: boolean
}

/**
 * Query to check if bank account exists
 */
export class CheckBankAccountExistsQuery extends BaseQuery<BankAccountExistsResult> {
  readonly queryType = 'banking.checkExists'

  constructor(
    readonly monoAccountId: string,
    readonly userId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CheckBankAccountExistsQuery
 */
export class CheckBankAccountExistsHandler
  implements IQueryHandler<CheckBankAccountExistsQuery, BankAccountExistsResult>
{
  readonly handlesQuery = 'banking.checkExists'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: CheckBankAccountExistsQuery
  ): Promise<Result<BankAccountExistsResult, ApplicationError>> {
    // Validate Mono account ID
    if (!MonoAccountId.isValid(query.monoAccountId)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid Mono account ID format'
        )
      )
    }

    const monoAccountId = MonoAccountId.fromString(query.monoAccountId)

    const exists = await this.repository.existsByMonoAccountId(
      monoAccountId,
      query.userId
    )

    return Result.ok({ exists })
  }
}
