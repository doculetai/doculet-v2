/**
 * Get Sponsor Sponsorships Query
 *
 * Retrieves all sponsorships for a sponsor with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { SponsorshipFilterOptions, SponsorshipSortOptions } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { PaginatedSponsorshipsDTO } from '../dto'
import { mapSponsorshipToSummaryDTO } from './mappers'

/**
 * Query to get sponsor's sponsorships
 */
export class GetSponsorSponsorshipsQuery extends BaseQuery<PaginatedSponsorshipsDTO> {
  readonly queryType = 'sponsorship.getSponsorSponsorships'

  constructor(
    readonly sponsorId: string,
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
 * Handler for GetSponsorSponsorshipsQuery
 */
export class GetSponsorSponsorshipsHandler
  implements IQueryHandler<GetSponsorSponsorshipsQuery, PaginatedSponsorshipsDTO>
{
  readonly handlesQuery = 'sponsorship.getSponsorSponsorships'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    query: GetSponsorSponsorshipsQuery
  ): Promise<Result<PaginatedSponsorshipsDTO, ApplicationError>> {
    // 1. Validate sponsor ID
    if (!query.sponsorId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor ID is required'
        )
      )
    }

    // 2. Get sponsorships from repository
    const result = await this.repository.findBySponsorId(query.sponsorId, {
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
