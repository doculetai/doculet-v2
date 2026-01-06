/**
 * Get User Bank Accounts Query
 *
 * Retrieves all bank accounts for a user with pagination and filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { BankAccountStatusType } from '@/domain/banking/value-objects/bank-account-status'
import type { IBankAccountRepository, BankAccountFilterOptions, BankAccountSortOptions } from '@/domain/banking/repositories/bank-account-repository'
import type { BankAccountSummaryDTO, PaginatedBankAccountsDTO } from '../dto'
import { mapBankAccountToSummary } from './mappers'

/**
 * Query options
 */
export interface GetUserBankAccountsOptions {
  status?: BankAccountStatusType | BankAccountStatusType[]
  bankCode?: string
  currency?: string
  needsReauth?: boolean
  sortField?: 'createdAt' | 'lastSyncedAt' | 'bankName' | 'status'
  sortDirection?: 'asc' | 'desc'
  page?: number
  limit?: number
}

/**
 * Query to get user's bank accounts
 */
export class GetUserBankAccountsQuery extends BaseQuery<PaginatedBankAccountsDTO> {
  readonly queryType = 'banking.getUserAccounts'

  constructor(
    readonly userId: string,
    readonly options?: GetUserBankAccountsOptions,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserBankAccountsQuery
 */
export class GetUserBankAccountsHandler
  implements IQueryHandler<GetUserBankAccountsQuery, PaginatedBankAccountsDTO>
{
  readonly handlesQuery = 'banking.getUserAccounts'

  constructor(private readonly repository: IBankAccountRepository) {}

  async execute(
    query: GetUserBankAccountsQuery
  ): Promise<Result<PaginatedBankAccountsDTO, ApplicationError>> {
    const options = query.options ?? {}

    // Build filter options
    const filters: BankAccountFilterOptions = {
      status: options.status,
      bankCode: options.bankCode,
      currency: options.currency,
      needsReauth: options.needsReauth,
    }

    // Build sort options
    const sort: BankAccountSortOptions | undefined =
      options.sortField
        ? {
            field: options.sortField,
            direction: options.sortDirection ?? 'desc',
          }
        : undefined

    // Execute query
    const result = await this.repository.findByUserId(query.userId, {
      filters,
      sort,
      page: options.page ?? 1,
      limit: options.limit ?? 20,
    })

    // Map to DTOs
    const accounts: BankAccountSummaryDTO[] = result.accounts.map(
      mapBankAccountToSummary
    )

    return Result.ok({
      accounts,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
