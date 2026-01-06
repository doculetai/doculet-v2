/**
 * Get Programs Query
 *
 * Search and list programs with pagination and filtering.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IProgramRepository, ProgramFilterOptions, ProgramSortOptions } from '@/domain/university/repositories/program-repository'
import type { ProgramSummaryDTO, PaginatedProgramsDTO } from '../dto'
import { mapProgramToSummaryDTO } from './mappers'

export interface GetProgramsFilters {
  universityId?: string
  type?: string | string[]
  department?: string
  isActive?: boolean
  hasIntake?: string
  searchQuery?: string
}

export interface GetProgramsSort {
  field: 'name' | 'code' | 'department' | 'createdAt' | 'tuition'
  direction: 'asc' | 'desc'
}

/**
 * Query to get/search programs
 */
export class GetProgramsQuery extends BaseQuery<PaginatedProgramsDTO> {
  readonly queryType = 'university.getPrograms'

  constructor(
    readonly filters?: GetProgramsFilters,
    readonly sort?: GetProgramsSort,
    readonly page: number = 1,
    readonly limit: number = 20,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetProgramsQuery
 */
export class GetProgramsHandler
  implements IQueryHandler<GetProgramsQuery, PaginatedProgramsDTO>
{
  readonly handlesQuery = 'university.getPrograms'

  constructor(private readonly repository: IProgramRepository) {}

  async execute(
    query: GetProgramsQuery
  ): Promise<Result<PaginatedProgramsDTO, ApplicationError>> {
    // 1. Build filter options
    const filters: ProgramFilterOptions = {}

    if (query.filters?.universityId) {
      filters.universityId = query.filters.universityId
    }
    if (query.filters?.type) {
      filters.type = query.filters.type as ProgramFilterOptions['type']
    }
    if (query.filters?.department) {
      filters.department = query.filters.department
    }
    if (query.filters?.isActive !== undefined) {
      filters.isActive = query.filters.isActive
    }
    if (query.filters?.hasIntake) {
      filters.hasIntake = query.filters.hasIntake
    }
    if (query.filters?.searchQuery) {
      filters.searchQuery = query.filters.searchQuery
    }

    // 2. Build sort options
    const sort: ProgramSortOptions = query.sort ?? {
      field: 'name',
      direction: 'asc',
    }

    // 3. Use search if there's a search query, otherwise filter
    let result
    if (query.filters?.searchQuery) {
      result = await this.repository.search(query.filters.searchQuery, {
        filters,
        sort,
        page: query.page,
        limit: query.limit,
      })
    } else if (query.filters?.universityId) {
      const { UniversityId } = await import('@/domain/university/value-objects/university-id')
      result = await this.repository.findByUniversityId(
        UniversityId.fromTrusted(query.filters.universityId),
        {
          filters,
          sort,
          page: query.page,
          limit: query.limit,
        }
      )
    } else {
      // Default: search all programs
      result = await this.repository.search('', {
        filters,
        sort,
        page: query.page,
        limit: query.limit,
      })
    }

    // 4. Map to DTOs
    const programs: ProgramSummaryDTO[] = result.programs.map(
      mapProgramToSummaryDTO
    )

    return Result.ok({
      programs,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
