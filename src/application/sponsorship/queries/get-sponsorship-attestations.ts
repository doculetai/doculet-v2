/**
 * Get Sponsorship Attestations Query
 *
 * Retrieves all attestations for a sponsorship with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { AttestationFilterOptions, AttestationSortOptions } from '@/domain/sponsorship/repositories/attestation-repository'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { PaginatedAttestationsDTO } from '../dto'
import { mapAttestationToSummaryDTO } from './mappers'

/**
 * Query to get attestations for a sponsorship
 */
export class GetSponsorshipAttestationsQuery extends BaseQuery<PaginatedAttestationsDTO> {
  readonly queryType = 'sponsorship.getSponsorshipAttestations'

  constructor(
    readonly sponsorshipId: string,
    readonly requesterId: string,
    readonly filters?: AttestationFilterOptions,
    readonly sort?: AttestationSortOptions,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorshipAttestationsQuery
 */
export class GetSponsorshipAttestationsHandler
  implements IQueryHandler<GetSponsorshipAttestationsQuery, PaginatedAttestationsDTO>
{
  readonly handlesQuery = 'sponsorship.getSponsorshipAttestations'

  constructor(
    private readonly attestationRepository: IAttestationRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    query: GetSponsorshipAttestationsQuery
  ): Promise<Result<PaginatedAttestationsDTO, ApplicationError>> {
    // 1. Validate sponsorship ID
    if (!query.sponsorshipId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsorship ID is required'
        )
      )
    }

    // 2. Verify sponsorship exists and requester has access
    const sponsorshipId = SponsorshipId.fromTrusted(query.sponsorshipId)
    const sponsorshipResult = await this.sponsorshipRepository.findById(sponsorshipId)

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Sponsorship not found: ${query.sponsorshipId}`
        )
      )
    }

    const sponsorship = sponsorshipResult.value

    if (
      sponsorship.studentId.value !== query.requesterId &&
      sponsorship.sponsorId.value !== query.requesterId
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this sponsorship'
        )
      )
    }

    // 3. Get attestations from repository
    const result = await this.attestationRepository.findBySponsorshipId(sponsorshipId, {
      filters: query.filters,
      sort: query.sort ?? { field: 'createdAt', direction: 'desc' },
      page: query.page,
      limit: query.limit,
    })

    // 4. Map to DTOs
    const attestations = result.attestations.map(mapAttestationToSummaryDTO)

    return Result.ok({
      attestations,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
