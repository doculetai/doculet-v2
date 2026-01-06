/**
 * Get Student Applications Query
 *
 * Retrieves all applications for a student with pagination and filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IApplicationRepository, ApplicationFilterOptions, ApplicationSortOptions } from '@/domain/university/repositories/application-repository'
import type { ApplicationSummaryDTO, PaginatedApplicationsDTO } from '../dto'
import { mapApplicationToSummaryDTO } from './mappers'

export interface GetStudentApplicationsFilters {
  status?: string | string[]
  intake?: string
}

export interface GetStudentApplicationsSort {
  field: 'createdAt' | 'submittedAt' | 'status' | 'intake'
  direction: 'asc' | 'desc'
}

/**
 * Query to get all applications for a student
 */
export class GetStudentApplicationsQuery extends BaseQuery<PaginatedApplicationsDTO> {
  readonly queryType = 'university.getStudentApplications'

  constructor(
    readonly studentId: string,
    readonly filters?: GetStudentApplicationsFilters,
    readonly sort?: GetStudentApplicationsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetStudentApplicationsQuery
 */
export class GetStudentApplicationsHandler
  implements IQueryHandler<GetStudentApplicationsQuery, PaginatedApplicationsDTO>
{
  readonly handlesQuery = 'university.getStudentApplications'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    query: GetStudentApplicationsQuery
  ): Promise<Result<PaginatedApplicationsDTO, ApplicationError>> {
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
    const filters: ApplicationFilterOptions = {
      studentId: query.studentId,
    }

    if (query.filters?.status) {
      filters.status = query.filters.status as ApplicationFilterOptions['status']
    }
    if (query.filters?.intake) {
      filters.intake = query.filters.intake
    }

    // 3. Build sort options
    const sort: ApplicationSortOptions = query.sort ?? {
      field: 'createdAt',
      direction: 'desc',
    }

    // 4. Fetch applications
    const result = await this.repository.findByStudentId(query.studentId, {
      filters,
      sort,
      page: query.page,
      limit: query.limit,
    })

    // 5. Map to DTOs
    const applications: ApplicationSummaryDTO[] = result.applications.map(
      mapApplicationToSummaryDTO
    )

    return Result.ok({
      applications,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
