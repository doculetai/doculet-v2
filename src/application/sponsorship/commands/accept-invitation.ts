/**
 * Accept Invitation Command
 *
 * Sponsor accepts an invitation via token.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to accept an invitation
 */
export class AcceptInvitationCommand extends BaseCommand<string> {
  readonly commandType = 'sponsorship.acceptInvitation'

  constructor(
    readonly token: string,
    readonly sponsorId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AcceptInvitationCommand
 */
export class AcceptInvitationHandler
  implements ICommandHandler<AcceptInvitationCommand, string>
{
  readonly handlesCommand = 'sponsorship.acceptInvitation'

  constructor(
    private readonly invitationRepository: ISponsorInvitationRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    command: AcceptInvitationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate inputs
    if (!command.token) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invitation token is required'
        )
      )
    }

    if (!command.sponsorId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor ID is required'
        )
      )
    }

    // 2. Create sponsor UserId
    const sponsorIdResult = UserId.create(command.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid sponsor ID: ${sponsorIdResult.error.message}`
        )
      )
    }

    // 3. Find the invitation by token
    const invitationResult = await this.invitationRepository.findByTokenString(command.token)
    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'Invalid or expired invitation token'
        )
      )
    }

    const invitation = invitationResult.value

    // 4. Check if invitation is expired
    if (invitation.isExpired) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This invitation has expired'
        )
      )
    }

    // 5. Check if invitation is still pending
    if (!invitation.isPending) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This invitation has already been responded to'
        )
      )
    }

    // 6. Check for existing sponsorship
    const existingSponsorship = await this.sponsorshipRepository.existsBetween(
      invitation.studentId.value,
      command.sponsorId
    )
    if (existingSponsorship) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A sponsorship already exists between you and this student'
        )
      )
    }

    // 7. Create the sponsorship
    const sponsorshipResult = Sponsorship.create({
      studentId: invitation.studentId,
      sponsorId: sponsorIdResult.value,
      relationship: invitation.relationship,
      invitationId: invitation.id.value,
    })

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          sponsorshipResult.error.message
        )
      )
    }

    // 8. Save the sponsorship first to get the ID
    const saveSponsorshipResult = await this.sponsorshipRepository.save(sponsorshipResult.value)
    if (!Result.isOk(saveSponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveSponsorshipResult.error.message
        )
      )
    }

    // 9. Accept the invitation with sponsorship ID
    const acceptResult = invitation.accept(command.sponsorId, sponsorshipResult.value.id.value)
    if (!Result.isOk(acceptResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          acceptResult.error.message
        )
      )
    }

    // 10. Update the invitation
    const saveInvitationResult = await this.invitationRepository.update(invitation)
    if (!Result.isOk(saveInvitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveInvitationResult.error.message
        )
      )
    }

    return Result.ok(sponsorshipResult.value.id.value)
  }
}
