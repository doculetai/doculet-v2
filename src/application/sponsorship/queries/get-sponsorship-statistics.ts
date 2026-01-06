/**
 * Get Sponsorship Statistics Query
 *
 * Retrieves sponsorship statistics for a user (student or sponsor).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { SponsorshipStatisticsDTO, InvitationStatisticsDTO, AttestationStatisticsDTO } from '../dto'
import { formatCurrency } from '../dto/sponsorship-dto'
import type { SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'

export interface SponsorshipStatsResponse {
  sponsorships: SponsorshipStatisticsDTO
  invitations: InvitationStatisticsDTO
  attestations: AttestationStatisticsDTO
}

/**
 * Query to get sponsorship statistics
 */
export class GetSponsorshipStatisticsQuery extends BaseQuery<SponsorshipStatsResponse> {
  readonly queryType = 'sponsorship.getStatistics'

  constructor(
    readonly userId: string,
    readonly role: 'student' | 'sponsor',
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetSponsorshipStatisticsQuery
 */
export class GetSponsorshipStatisticsHandler
  implements IQueryHandler<GetSponsorshipStatisticsQuery, SponsorshipStatsResponse>
{
  readonly handlesQuery = 'sponsorship.getStatistics'

  constructor(
    private readonly sponsorshipRepository: ISponsorshipRepository,
    private readonly invitationRepository: ISponsorInvitationRepository,
    private readonly attestationRepository: IAttestationRepository
  ) {}

  async execute(
    query: GetSponsorshipStatisticsQuery
  ): Promise<Result<SponsorshipStatsResponse, ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Get sponsorship stats
    const sponsorshipStats = await this.sponsorshipRepository.getStats(query.userId, query.role)

    // 3. Get invitation stats (only for students)
    let invitationStats: InvitationStatisticsDTO = {
      total: 0,
      pending: 0,
      accepted: 0,
      declined: 0,
      expired: 0,
      acceptanceRate: 0,
      byRelationship: {} as Record<SponsorRelationshipType, number>,
      recentActivity: {
        sentLast7Days: 0,
        acceptedLast7Days: 0,
        expiredLast7Days: 0,
      },
    }

    if (query.role === 'student') {
      const invStats = await this.invitationRepository.getStatsByStudent(query.userId)
      const totalResponded = invStats.accepted + invStats.declined

      invitationStats = {
        total: invStats.total,
        pending: invStats.pending,
        accepted: invStats.accepted,
        declined: invStats.declined,
        expired: invStats.expired,
        acceptanceRate: totalResponded > 0 ? invStats.accepted / totalResponded : 0,
        byRelationship: {} as Record<SponsorRelationshipType, number>,
        recentActivity: {
          sentLast7Days: 0, // Would need additional query
          acceptedLast7Days: 0,
          expiredLast7Days: 0,
        },
      }
    }

    // 4. Get attestation stats
    const attestStats = await this.attestationRepository.getStats(query.userId, query.role)
    const attestationStats: AttestationStatisticsDTO = {
      total: attestStats.total,
      pending: attestStats.pending,
      signed: attestStats.signed,
      approved: attestStats.approved,
      rejected: attestStats.rejected,
      revoked: 0, // Not tracked in basic stats
      flaggedCount: attestStats.flagged,
      flagRate: attestStats.total > 0 ? attestStats.flagged / attestStats.total : 0,
      byStatus: {
        pending: attestStats.pending,
        signed: attestStats.signed,
        approved: attestStats.approved,
        rejected: attestStats.rejected,
        flagged: attestStats.flagged,
        expired: 0, // Not tracked in basic stats
      },
      needingReview: attestStats.flagged,
      averageReviewTimeHours: null, // Would need additional query
    }

    // 5. Build response
    const response: SponsorshipStatsResponse = {
      sponsorships: {
        total: sponsorshipStats.total,
        active: sponsorshipStats.active,
        pending: sponsorshipStats.pending,
        revoked: sponsorshipStats.revoked,
        declined: 0, // Not tracked separately
        totalCommitmentCents: sponsorshipStats.totalCommitmentCents,
        totalCommitmentFormatted: formatCurrency(sponsorshipStats.totalCommitmentCents, 'NGN'),
        byRelationship: {} as Record<SponsorRelationshipType, number>,
        byStatus: {
          pending: sponsorshipStats.pending,
          accepted: sponsorshipStats.active,
          declined: 0,
          revoked: sponsorshipStats.revoked,
          expired: 0, // Not tracked in basic stats
        },
        flaggedCount: 0, // Would need additional query
      },
      invitations: invitationStats,
      attestations: attestationStats,
    }

    return Result.ok(response)
  }
}
