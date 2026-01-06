/**
 * Get Sponsorship By ID Query
 *
 * Retrieves full sponsorship details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { SponsorshipDTO } from '../dto'
import { mapSponsorshipToDTO } from './mappers'

/**
 * Query to get a sponsorship by ID
 */
export class GetSponsorshipByIdQuery extends BaseQuery<SponsorshipDTO> {
  readonly queryType = 'sponsorship.getById'

  constructor(
    readonly sponsorshipId: string,
    readonly requesterId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorshipByIdQuery
 */
export class GetSponsorshipByIdHandler
  implements IQueryHandler<GetSponsorshipByIdQuery, SponsorshipDTO>
{
  readonly handlesQuery = 'sponsorship.getById'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    query: GetSponsorshipByIdQuery
  ): Promise<Result<SponsorshipDTO, ApplicationError>> {
    // 1. Validate sponsorship ID
    if (!query.sponsorshipId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsorship ID is required'
        )
      )
    }

    // 2. Find the sponsorship
    const id = SponsorshipId.fromTrusted(query.sponsorshipId)
    const sponsorshipResult = await this.repository.findById(id)

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Sponsorship not found: ${query.sponsorshipId}`
        )
      )
    }

    const sponsorship = sponsorshipResult.value

    // 3. Verify requester has access (student or sponsor)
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

    // 4. Map to DTO and return
    return Result.ok(mapSponsorshipToDTO(sponsorship))
  }
}
