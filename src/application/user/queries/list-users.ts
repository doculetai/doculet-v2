/**
 * List Users Query
 *
 * Retrieves paginated list of users (admin functionality).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result, type PaginationParams } from '@/domain/shared/types'
import { type PaginatedResult } from '@/application/shared/cqrs'
import type { UserRoleType } from '@/domain/user/value-objects/user-role'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'
import type { IUserRepository, UserFilterOptions, UserSortOptions } from '@/domain/user/repositories'
import type { UserSummaryDTO } from '../dto'
import { mapUserToSummary } from './mappers'

/**
 * Filter options for listing users
 */
export interface ListUsersFilters {
  role?: UserRoleType | UserRoleType[]
  status?: ProfileStatusType | ProfileStatusType[]
  emailVerified?: boolean
  identityVerified?: boolean
  onboardingCompleted?: boolean
  createdAfter?: Date | string
  createdBefore?: Date | string
  searchTerm?: string
}

/**
 * Sort options for listing users
 */
export interface ListUsersSortOptions {
  field: 'createdAt' | 'updatedAt' | 'email' | 'lastName'
  direction: 'asc' | 'desc'
}

/**
 * Query to list users
 */
export class ListUsersQuery extends BaseQuery<PaginatedResult<UserSummaryDTO>> {
  readonly queryType = 'user.listUsers'

  constructor(
    readonly filters?: ListUsersFilters,
    readonly sort?: ListUsersSortOptions,
    readonly pagination?: PaginationParams,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ListUsersQuery
 */
export class ListUsersHandler
  implements IQueryHandler<ListUsersQuery, PaginatedResult<UserSummaryDTO>>
{
  readonly handlesQuery = 'user.listUsers'

  constructor(private readonly repository: IUserRepository) {}

  async execute(
    query: ListUsersQuery
  ): Promise<Result<PaginatedResult<UserSummaryDTO>, ApplicationError>> {
    // 1. Build filter options
    const filters: UserFilterOptions = {}
    if (query.filters) {
      filters.role = query.filters.role
      filters.status = query.filters.status
      filters.emailVerified = query.filters.emailVerified
      filters.identityVerified = query.filters.identityVerified
      filters.onboardingCompleted = query.filters.onboardingCompleted
      filters.searchTerm = query.filters.searchTerm

      if (query.filters.createdAfter) {
        filters.createdAfter =
          typeof query.filters.createdAfter === 'string'
            ? new Date(query.filters.createdAfter)
            : query.filters.createdAfter
      }

      if (query.filters.createdBefore) {
        filters.createdBefore =
          typeof query.filters.createdBefore === 'string'
            ? new Date(query.filters.createdBefore)
            : query.filters.createdBefore
      }
    }

    // 2. Build sort options
    const sort: UserSortOptions | undefined = query.sort
      ? {
          field: query.sort.field,
          direction: query.sort.direction,
        }
      : undefined

    // 3. Set pagination defaults
    const pagination = {
      page: query.pagination?.page ?? 1,
      limit: query.pagination?.limit ?? 20,
    }

    // 4. Fetch users from repository
    const result = await this.repository.findMany({
      filters,
      sort,
      ...pagination,
    })

    // 5. Map to DTOs
    const items = result.users.map(mapUserToSummary)

    // 6. Return paginated result
    return Result.ok({
      items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
