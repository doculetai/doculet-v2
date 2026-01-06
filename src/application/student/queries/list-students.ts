/**
 * List Students Query
 *
 * Retrieves a paginated list of students with filtering and sorting.
 * Primarily used for admin dashboards and university views.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result, DomainError, type PaginationParams, type SortDirection } from '@/domain/shared/types'
import type { ProfileStatusType } from '@/domain/user/value-objects/profile-status'
import type { IUserRepository, UserFilterOptions, UserSortOptions } from '@/domain/user/repositories'
import type { PaginatedStudentsDTO, StudentSummaryDTO } from '../dto'
import { toStudentSummaryDTO } from './mappers'

/**
 * Filter options for listing students
 */
export interface ListStudentsFilters {
  /**
   * Filter by profile status
   */
  status?: ProfileStatusType | ProfileStatusType[]

  /**
   * Filter by verification tier
   */
  verificationTier?: 'unverified' | 'ai_only' | 'bank_confirmed' | 'full' | Array<'unverified' | 'ai_only' | 'bank_confirmed' | 'full'>

  /**
   * Filter by email verification status
   */
  emailVerified?: boolean

  /**
   * Filter by identity verification status
   */
  identityVerified?: boolean

  /**
   * Filter by onboarding completion
   */
  onboardingCompleted?: boolean

  /**
   * Filter by target university (partial match)
   */
  universityTarget?: string

  /**
   * Filter by intended enrollment year
   */
  enrollmentYear?: number

  /**
   * Filter by creation date range
   */
  createdAfter?: Date | string
  createdBefore?: Date | string

  /**
   * Filter by last activity date
   */
  lastActiveAfter?: Date | string

  /**
   * Filter students with pending actions
   */
  hasPendingActions?: boolean

  /**
   * Filter students with sponsors
   */
  hasSponsors?: boolean

  /**
   * Filter by minimum funding amount (in cents)
   */
  minFundingCents?: number

  /**
   * Search term for email, name, or university
   */
  searchTerm?: string
}

/**
 * Sort options for listing students
 */
export interface ListStudentsSortOptions {
  field: 'createdAt' | 'updatedAt' | 'email' | 'lastName' | 'verificationProgress' | 'totalFunding' | 'lastActiveAt'
  direction: SortDirection
}

/**
 * Query to list students
 */
export class ListStudentsQuery extends BaseQuery<PaginatedStudentsDTO> {
  readonly queryType = 'student.listStudents'

  constructor(
    readonly filters?: ListStudentsFilters,
    readonly sort?: ListStudentsSortOptions,
    readonly pagination?: PaginationParams,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Extended student repository interface with metrics
 */
export interface IStudentQueryRepository extends IUserRepository {
  /**
   * Find students with metrics data
   */
  findStudentsWithMetrics(options: {
    filters: StudentFilterOptions
    sort?: StudentSortOptions
    page: number
    limit: number
  }): Promise<{
    students: Array<{
      user: Awaited<ReturnType<IUserRepository['findById']>> extends Result<infer U, DomainError> ? U : never
      metrics: {
        verificationProgress: number
        verificationTier: 'ai_only' | 'bank_confirmed' | 'full' | null
        documentCount: number
        sponsorCount: number
        totalFundingCents: number
        hasPendingActions: boolean
        lastActiveAt: Date | null
      }
    }>
    total: number
    page: number
    limit: number
    hasMore: boolean
  }>
}

/**
 * Student-specific filter options
 */
export interface StudentFilterOptions extends UserFilterOptions {
  verificationTier?: string | string[]
  universityTarget?: string
  enrollmentYear?: number
  hasPendingActions?: boolean
  hasSponsors?: boolean
  minFundingCents?: number
  lastActiveAfter?: Date
}

/**
 * Student-specific sort options
 */
export interface StudentSortOptions {
  field: 'createdAt' | 'updatedAt' | 'email' | 'lastName' | 'verificationProgress' | 'totalFunding' | 'lastActiveAt'
  direction: 'asc' | 'desc'
}

/**
 * Handler for ListStudentsQuery
 */
export class ListStudentsHandler
  implements IQueryHandler<ListStudentsQuery, PaginatedStudentsDTO>
{
  readonly handlesQuery = 'student.listStudents'

  constructor(private readonly repository: IUserRepository | IStudentQueryRepository) {}

  async execute(
    query: ListStudentsQuery
  ): Promise<Result<PaginatedStudentsDTO, ApplicationError>> {
    // 1. Build filter options
    const filters = this.buildFilters(query.filters)

    // 2. Build sort options
    const sort = this.buildSort(query.sort)

    // 3. Set pagination defaults
    const pagination = {
      page: query.pagination?.page ?? 1,
      limit: Math.min(query.pagination?.limit ?? 20, 100), // Max 100 per page
    }

    // 4. Check if repository supports metrics query
    if ('findStudentsWithMetrics' in this.repository) {
      return this.executeWithMetrics(query, filters, sort, pagination)
    }

    // 5. Fall back to basic query
    return this.executeBasic(query, filters, sort, pagination)
  }

  /**
   * Execute query with metrics support
   */
  private async executeWithMetrics(
    _query: ListStudentsQuery,
    filters: StudentFilterOptions,
    sort: StudentSortOptions | undefined,
    pagination: { page: number; limit: number }
  ): Promise<Result<PaginatedStudentsDTO, ApplicationError>> {
    const repo = this.repository as IStudentQueryRepository

    try {
      const result = await repo.findStudentsWithMetrics({
        filters,
        sort,
        ...pagination,
      })

      const students: StudentSummaryDTO[] = result.students.map(({ user, metrics }) =>
        toStudentSummaryDTO(user, metrics)
      )

      return Result.ok({
        students,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
        hasMore: result.hasMore,
      })
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.QUERY_EXECUTION_FAILED,
          'Failed to fetch students with metrics',
          error instanceof Error ? error : undefined
        )
      )
    }
  }

  /**
   * Execute basic query without metrics
   */
  private async executeBasic(
    _query: ListStudentsQuery,
    filters: UserFilterOptions,
    sort: StudentSortOptions | undefined,
    pagination: { page: number; limit: number }
  ): Promise<Result<PaginatedStudentsDTO, ApplicationError>> {
    try {
      // Force role filter to student
      filters.role = 'student'

      // Convert StudentSortOptions to UserSortOptions, falling back to createdAt for student-specific fields
      const userSort: UserSortOptions | undefined = sort
        ? {
            field: (['createdAt', 'updatedAt', 'email', 'lastName'] as const).includes(sort.field as 'createdAt' | 'updatedAt' | 'email' | 'lastName')
              ? (sort.field as 'createdAt' | 'updatedAt' | 'email' | 'lastName')
              : 'createdAt',
            direction: sort.direction,
          }
        : undefined

      const result = await this.repository.findMany({
        filters,
        sort: userSort,
        ...pagination,
      })

      // Map to student summaries with default metrics
      const students: StudentSummaryDTO[] = result.users.map((user) =>
        toStudentSummaryDTO(user, {
          verificationProgress: 0,
          verificationTier: null,
          documentCount: 0,
          sponsorCount: 0,
          totalFundingCents: 0,
          hasPendingActions: false,
          lastActiveAt: user.lastLoginAt ?? null,
        })
      )

      return Result.ok({
        students,
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: Math.ceil(result.total / result.limit),
        hasMore: result.hasMore,
      })
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.QUERY_EXECUTION_FAILED,
          'Failed to fetch students',
          error instanceof Error ? error : undefined
        )
      )
    }
  }

  /**
   * Build filter options from query
   */
  private buildFilters(queryFilters?: ListStudentsFilters): StudentFilterOptions {
    const filters: StudentFilterOptions = {
      role: 'student', // Always filter to students only
    }

    if (!queryFilters) return filters

    // Status filter
    if (queryFilters.status) {
      filters.status = queryFilters.status
    }

    // Verification tier filter
    if (queryFilters.verificationTier) {
      filters.verificationTier = queryFilters.verificationTier
    }

    // Boolean filters
    if (queryFilters.emailVerified !== undefined) {
      filters.emailVerified = queryFilters.emailVerified
    }

    if (queryFilters.identityVerified !== undefined) {
      filters.identityVerified = queryFilters.identityVerified
    }

    if (queryFilters.onboardingCompleted !== undefined) {
      filters.onboardingCompleted = queryFilters.onboardingCompleted
    }

    // University target
    if (queryFilters.universityTarget) {
      filters.universityTarget = queryFilters.universityTarget
    }

    // Enrollment year
    if (queryFilters.enrollmentYear) {
      filters.enrollmentYear = queryFilters.enrollmentYear
    }

    // Date filters
    if (queryFilters.createdAfter) {
      filters.createdAfter = toDate(queryFilters.createdAfter)
    }

    if (queryFilters.createdBefore) {
      filters.createdBefore = toDate(queryFilters.createdBefore)
    }

    if (queryFilters.lastActiveAfter) {
      filters.lastActiveAfter = toDate(queryFilters.lastActiveAfter)
    }

    // Additional filters
    if (queryFilters.hasPendingActions !== undefined) {
      filters.hasPendingActions = queryFilters.hasPendingActions
    }

    if (queryFilters.hasSponsors !== undefined) {
      filters.hasSponsors = queryFilters.hasSponsors
    }

    if (queryFilters.minFundingCents !== undefined) {
      filters.minFundingCents = queryFilters.minFundingCents
    }

    // Search term
    if (queryFilters.searchTerm) {
      filters.searchTerm = queryFilters.searchTerm
    }

    return filters
  }

  /**
   * Build sort options from query
   */
  private buildSort(querySort?: ListStudentsSortOptions): StudentSortOptions | undefined {
    if (!querySort) {
      // Default sort: most recent first
      return {
        field: 'createdAt',
        direction: 'desc',
      }
    }

    return {
      field: querySort.field,
      direction: querySort.direction,
    }
  }
}

/**
 * Convert string or Date to Date
 */
function toDate(value: string | Date): Date {
  return typeof value === 'string' ? new Date(value) : value
}
