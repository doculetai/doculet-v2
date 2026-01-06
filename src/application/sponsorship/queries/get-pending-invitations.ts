/**
 * Get Pending Invitations Query
 *
 * Retrieves pending invitations for a student with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { InvitationSortOptions, InvitationFilterOptions } from '@/domain/sponsorship/repositories/invitation-repository'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { PaginatedInvitationsDTO } from '../dto'
import { mapInvitationToSummaryDTO } from './mappers'

/**
 * Query to get pending invitations
 */
export class GetPendingInvitationsQuery extends BaseQuery<PaginatedInvitationsDTO> {
  readonly queryType = 'sponsorship.getPendingInvitations'

  constructor(
    readonly studentId: string,
    readonly includeExpired?: boolean,
    readonly sort?: InvitationSortOptions,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPendingInvitationsQuery
 */
export class GetPendingInvitationsHandler
  implements IQueryHandler<GetPendingInvitationsQuery, PaginatedInvitationsDTO>
{
  readonly handlesQuery = 'sponsorship.getPendingInvitations'

  constructor(private readonly repository: ISponsorInvitationRepository) {}

  async execute(
    query: GetPendingInvitationsQuery
  ): Promise<Result<PaginatedInvitationsDTO, ApplicationError>> {
    // 1. Validate student ID
    if (!query.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Student ID is required'
        )
      )
    }

    // 2. Build filters
    const filters: InvitationFilterOptions = query.includeExpired
      ? { status: ['pending', 'expired'] }
      : { status: 'pending', isExpired: false }

    // 3. Get invitations from repository
    const result = await this.repository.findByStudentId(query.studentId, {
      filters,
      sort: query.sort ?? { field: 'createdAt', direction: 'desc' },
      page: query.page,
      limit: query.limit,
    })

    // 4. Map to DTOs
    const invitations = result.invitations.map(mapInvitationToSummaryDTO)

    return Result.ok({
      invitations,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}
