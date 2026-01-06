/**
 * Get Invitation By Token Query
 *
 * Retrieves invitation details by token (for public accept/decline pages).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { PublicInvitationDTO } from '../dto'
import { getRelationshipLabel, formatCurrency, getPeriodLabel } from '../dto/sponsorship-dto'

/**
 * Query to get an invitation by token
 */
export class GetInvitationByTokenQuery extends BaseQuery<PublicInvitationDTO> {
  readonly queryType = 'sponsorship.getInvitationByToken'

  constructor(
    readonly token: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetInvitationByTokenQuery
 */
export class GetInvitationByTokenHandler
  implements IQueryHandler<GetInvitationByTokenQuery, PublicInvitationDTO>
{
  readonly handlesQuery = 'sponsorship.getInvitationByToken'

  constructor(private readonly repository: ISponsorInvitationRepository) {}

  async execute(
    query: GetInvitationByTokenQuery
  ): Promise<Result<PublicInvitationDTO, ApplicationError>> {
    // 1. Validate token
    if (!query.token) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invitation token is required'
        )
      )
    }

    // 2. Find the invitation
    const invitationResult = await this.repository.findByTokenString(query.token)

    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'Invitation not found or expired'
        )
      )
    }

    const invitation = invitationResult.value

    // 3. Map to public DTO (limited info for security)
    const commitment = invitation.commitment
      ? {
          amountCents: invitation.commitment.amountCents,
          currency: invitation.commitment.currency,
          period: invitation.commitment.period as 'one_time' | 'monthly' | 'semester' | 'annual',
          periodLabel: getPeriodLabel(invitation.commitment.period as 'one_time' | 'monthly' | 'semester' | 'annual'),
          formatted: formatCurrency(invitation.commitment.amountCents, invitation.commitment.currency),
          formattedWithPeriod: invitation.commitment.period === 'one_time'
            ? formatCurrency(invitation.commitment.amountCents, invitation.commitment.currency)
            : `${formatCurrency(invitation.commitment.amountCents, invitation.commitment.currency)}/${getPeriodLabel(invitation.commitment.period as 'one_time' | 'monthly' | 'semester' | 'annual').toLowerCase()}`,
        }
      : null

    const dto: PublicInvitationDTO = {
      id: invitation.id.value,
      sponsorName: invitation.sponsorName ?? '',
      relationship: invitation.relationship.value,
      relationshipLabel: getRelationshipLabel(invitation.relationship.value),
      commitment,
      message: invitation.message,
      expiresAt: invitation.expiresAt.toISOString(),
      isExpired: invitation.isExpired,
      isValid: invitation.isPending && !invitation.isExpired,
      studentName: null, // Could be enriched with user lookup
      studentEmail: null,
    }

    return Result.ok(dto)
  }
}
