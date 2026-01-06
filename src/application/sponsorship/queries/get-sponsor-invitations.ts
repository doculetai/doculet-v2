/**
 * Get Sponsor Invitations Query
 *
 * Retrieves all invitations received by a sponsor (by email) with pagination.
 * Includes student information for sponsor dashboard views.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { InvitationFilterOptions, InvitationSortOptions } from '@/domain/sponsorship/repositories/invitation-repository'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { IUserRepository } from '@/domain/user/repositories'
// PaginatedInvitationsDTO unused - kept for future reference
// import type { PaginatedInvitationsDTO } from '../dto'
import type { SponsorInvitationSummaryDTO } from '../dto/sponsor-invitation-dto'
import { mapInvitationToSummaryDTO } from './mappers'
import { UserId } from '@/domain/shared/value-objects/user-id'

/**
 * Paginated result for sponsor invitations
 */
export interface PaginatedSponsorInvitationsDTO {
  invitations: SponsorInvitationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get all invitations received by a sponsor
 */
export class GetSponsorInvitationsQuery extends BaseQuery<PaginatedSponsorInvitationsDTO> {
  readonly queryType = 'sponsorship.getSponsorInvitations'

  constructor(
    readonly sponsorEmail: string,
    readonly filters?: InvitationFilterOptions,
    readonly sort?: InvitationSortOptions,
    readonly page?: number,
    readonly limit?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorInvitationsQuery
 */
export class GetSponsorInvitationsHandler
  implements IQueryHandler<GetSponsorInvitationsQuery, PaginatedSponsorInvitationsDTO>
{
  readonly handlesQuery = 'sponsorship.getSponsorInvitations'

  constructor(
    private readonly repository: ISponsorInvitationRepository,
    private readonly userRepository?: IUserRepository
  ) {}

  async execute(
    query: GetSponsorInvitationsQuery
  ): Promise<Result<PaginatedSponsorInvitationsDTO, ApplicationError>> {
    // 1. Validate sponsor email
    if (!query.sponsorEmail || !query.sponsorEmail.trim()) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor email is required'
        )
      )
    }

    // 2. Get invitations from repository
    const result = await this.repository.findBySponsorEmail(
      query.sponsorEmail.toLowerCase().trim(),
      {
        filters: query.filters,
        sort: query.sort ?? { field: 'createdAt', direction: 'desc' },
        page: query.page,
        limit: query.limit,
      }
    )

    // 3. Get unique student IDs for enrichment
    const studentIds = [...new Set(result.invitations.map(i => i.studentId.value))]

    // 4. Fetch students if repository is available
    const studentMap = new Map<string, { name: string; email: string }>()

    if (this.userRepository) {
      const studentPromises = studentIds.map(async (studentId) => {
        const userIdResult = UserId.create(studentId)
        if (!Result.isOk(userIdResult)) return null
        const userResult = await this.userRepository!.findById(userIdResult.value)
        if (!Result.isOk(userResult)) return null
        const user = userResult.value
        const profile = user.profile
        return {
          id: studentId,
          name:
            (profile?.firstName && profile?.lastName
              ? `${profile.firstName} ${profile.lastName}`.trim()
              : profile?.firstName) || 'Unknown Student',
          email: user.email?.value || '',
        }
      })

      const studentResults = await Promise.all(studentPromises)

      studentResults.forEach((r) => {
        if (r) studentMap.set(r.id, { name: r.name, email: r.email })
      })
    }

    // 5. Map to enhanced DTOs with student info
    const enhancedInvitations: SponsorInvitationSummaryDTO[] = result.invitations.map((invitation) => {
      const summary = mapInvitationToSummaryDTO(invitation)
      const student = studentMap.get(invitation.studentId.value) || {
        name: 'Unknown Student',
        email: '',
      }

      return {
        id: summary.id,
        studentId: invitation.studentId.value,
        studentName: student.name,
        studentEmail: student.email,
        sponsorEmail: summary.sponsorEmail,
        relationship: summary.relationship,
        relationshipLabel: summary.relationshipLabel,
        status: summary.status,
        statusLabel: summary.statusLabel,
        statusColor: summary.statusColor,
        commitment: summary.commitment,
        expiresAt: summary.expiresAt,
        isExpired: summary.isExpired,
        createdAt: summary.createdAt,
        creditsAllocated: summary.commitment?.amountCents || 0,
      }
    })

    return Result.ok({
      invitations: enhancedInvitations,
      total: result.total,
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
    })
  }
}

