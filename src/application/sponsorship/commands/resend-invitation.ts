/**
 * Resend Invitation Command
 *
 * Student resends an expired or pending invitation.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { InvitationId } from '@/domain/sponsorship/value-objects/invitation-id'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'

/**
 * Command to resend an invitation
 */
export class ResendInvitationCommand extends BaseCommand<string> {
  readonly commandType = 'sponsorship.resendInvitation'

  constructor(
    readonly invitationId: string,
    readonly studentId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ResendInvitationCommand
 */
export class ResendInvitationHandler
  implements ICommandHandler<ResendInvitationCommand, string>
{
  readonly handlesCommand = 'sponsorship.resendInvitation'

  constructor(private readonly repository: ISponsorInvitationRepository) {}

  async execute(
    command: ResendInvitationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Find the invitation
    const id = InvitationId.fromTrusted(command.invitationId)
    const invitationResult = await this.repository.findById(id)

    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Invitation not found: ${command.invitationId}`
        )
      )
    }

    const invitation = invitationResult.value

    // 2. Verify the student is authorized
    if (invitation.studentId.value !== command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the student who sent this invitation can resend it'
        )
      )
    }

    // 3. Check if invitation can be resent
    if (invitation.isAccepted) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cannot resend an accepted invitation'
        )
      )
    }

    if (invitation.isDeclined) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cannot resend a declined invitation. Please create a new invitation.'
        )
      )
    }

    // 4. Resend (refresh token and expiry)
    const resendResult = invitation.resend()
    if (!Result.isOk(resendResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          resendResult.error.message
        )
      )
    }

    // 5. Save the updated invitation
    const saveResult = await this.repository.update(invitation)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // Note: Email should be triggered by domain event handler

    return Result.ok(invitation.token.value)
  }
}
