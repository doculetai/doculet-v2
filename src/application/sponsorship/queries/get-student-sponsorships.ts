/**
 * Get Student Sponsorships Query
 *
 * Retrieves all sponsorships for a student with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { SponsorshipFilterOptions, SponsorshipSortOptions } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { PaginatedSponsorshipsDTO } from '../dto'
import { mapSponsorshipToSummaryDTO } from './mappers'

/**
 * Query to get student sponsorships
 */
export class GetStudentSponsorshipsQuery extends BaseQuery<PaginatedSponsorshipsDTO> {
  readonly queryType = 'sponsorship.getStudentSponsorships'

  constructor(
    readonly studentId: string,
    readonly filters?: SponsorshipFilterOptions,
    readonly sort?: SponsorshipSortOptions,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetStudentSponsorshipsQuery
 */
export class GetStudentSponsorshipsHandler
  implements IQueryHandler<GetStudentSponsorshipsQuery, PaginatedSponsorshipsDTO>
{
  readonly handlesQuery = 'sponsorship.getStudentSponsorships'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    query: GetStudentSponsorshipsQuery
  ): Promise<Result<PaginatedSponsorshipsDTO, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Get sponsorships from repository
    const result = await this.repository.findByStudentId(query.studentId, {
      filters: query.filters,
      sort: query.sort,
      page: query.page,
      limit: query.limit,
    })

    // 3. Map to DTOs
    const sponsorships = result.sponsorships.map(mapSponsorshipToSummaryDTO)

    return Result.ok({
      sponsorships,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
