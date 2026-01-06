/**
 * Get Student Enrollments Query
 *
 * Retrieves all enrollments for a student with pagination and filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IEnrollmentRepository, EnrollmentFilterOptions, EnrollmentSortOptions } from '@/domain/university/repositories/enrollment-repository'
import type { EnrollmentSummaryDTO, PaginatedEnrollmentsDTO } from '../dto'
import { mapEnrollmentToSummaryDTO } from './mappers'

export interface GetStudentEnrollmentsFilters {
  status?: string | string[]
  isActive?: boolean
}

export interface GetStudentEnrollmentsSort {
  field: 'createdAt' | 'activatedAt' | 'status'
  direction: 'asc' | 'desc'
}

/**
 * Query to get all enrollments for a student
 */
export class GetStudentEnrollmentsQuery extends BaseQuery<PaginatedEnrollmentsDTO> {
  readonly queryType = 'university.getStudentEnrollments'

  constructor(
    readonly studentId: string,
    readonly filters?: GetStudentEnrollmentsFilters,
    readonly sort?: GetStudentEnrollmentsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetStudentEnrollmentsQuery
 */
export class GetStudentEnrollmentsHandler
  implements IQueryHandler<GetStudentEnrollmentsQuery, PaginatedEnrollmentsDTO>
{
  readonly handlesQuery = 'university.getStudentEnrollments'

  constructor(private readonly repository: IEnrollmentRepository) {}

  async execute(
    query: GetStudentEnrollmentsQuery
  ): Promise<Result<PaginatedEnrollmentsDTO, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Build filter options
    const filters: EnrollmentFilterOptions = {
      studentId: query.studentId,
    }

    if (query.filters?.status) {
      filters.status = query.filters.status as EnrollmentFilterOptions['status']
    }
    if (query.filters?.isActive !== undefined) {
      filters.isActive = query.filters.isActive
    }

    // 3. Build sort options
    const sort: EnrollmentSortOptions = query.sort ?? {
      field: 'createdAt',
      direction: 'desc',
    }

    // 4. Fetch enrollments
    const result = await this.repository.findByStudentId(query.studentId, {
      filters,
      sort,
      page: query.page,
      limit: query.limit,
    })

    // 5. Map to DTOs
    const enrollments: EnrollmentSummaryDTO[] = result.enrollments.map(
      mapEnrollmentToSummaryDTO
    )

    return Result.ok({
      enrollments,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
