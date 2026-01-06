/**
 * Get Program Applications Query
 *
 * Retrieves all applications submitted for a specific program
 * with filtering and pagination support.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { ProgramId } from '@/domain/university/value-objects/program-id'
import type {
  IApplicationRepository,
  ApplicationFilterOptions,
  ApplicationSortOptions,
} from '@/domain/university/repositories/application-repository'
import type { ApplicationSummaryDTO, PaginatedApplicationsDTO } from '../dto'
import { mapApplicationToSummaryDTO } from './mappers'
import type { ApplicationStatusType } from '@/domain/university/value-objects/application-status'

/**
 * Filter options for program applications
 */
export interface GetProgramApplicationsFilters {
  status?: ApplicationStatusType | ApplicationStatusType[]
  intake?: string
  submittedAfter?: Date
  submittedBefore?: Date
  hasDocuments?: boolean
}

/**
 * Sort options for program applications
 */
export interface GetProgramApplicationsSort {
  field: 'createdAt' | 'submittedAt' | 'status' | 'intake'
  direction: 'asc' | 'desc'
}

/**
 * Query to get applications for a program
 */
export class GetProgramApplicationsQuery extends BaseQuery<PaginatedApplicationsDTO> {
  readonly queryType = 'university.getProgramApplications'

  constructor(
    readonly programId: string,
    readonly requesterId: string, // University admin or system
    readonly filters?: GetProgramApplicationsFilters,
    readonly sort?: GetProgramApplicationsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetProgramApplicationsQuery
 */
export class GetProgramApplicationsHandler
  implements IQueryHandler<GetProgramApplicationsQuery, PaginatedApplicationsDTO>
{
  readonly handlesQuery = 'university.getProgramApplications'

  constructor(private readonly repository: IApplicationRepository) {}

  async execute(
    query: GetProgramApplicationsQuery
  ): Promise<Result<PaginatedApplicationsDTO, ApplicationError>> {
    // 1. Validate program ID
    if (!query.programId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Program ID is required'
        )
      )
    }

    // 2. Create Program ID value object
    const programId = ProgramId.fromTrusted(query.programId)

    // 3. Build filter options
    const filters: ApplicationFilterOptions = {
      programId: query.programId,
    }
    if (query.filters?.status) {
      filters.status = query.filters.status
    }
    if (query.filters?.intake) {
      filters.intake = query.filters.intake
    }
    if (query.filters?.submittedAfter) {
      filters.submittedAfter = query.filters.submittedAfter
    }
    if (query.filters?.submittedBefore) {
      filters.submittedBefore = query.filters.submittedBefore
    }
    if (query.filters?.hasDocuments !== undefined) {
      filters.hasDocuments = query.filters.hasDocuments
    }

    // 4. Build sort options
    const sort: ApplicationSortOptions = query.sort ?? {
      field: 'createdAt',
      direction: 'desc',
    }

    // 5. Fetch applications
    const result = await this.repository.findByProgramId(programId, {
      filters,
      sort,
      page: query.page,
      limit: query.limit,
    })

    // 6. Map to DTOs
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
