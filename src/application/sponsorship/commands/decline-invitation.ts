/**
 * Decline Invitation Command
 *
 * Sponsor declines an invitation via token.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'

/**
 * Command to decline an invitation
 */
export class DeclineInvitationCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.declineInvitation'

  constructor(
    readonly token: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for DeclineInvitationCommand
 */
export class DeclineInvitationHandler
  implements ICommandHandler<DeclineInvitationCommand, void>
{
  readonly handlesCommand = 'sponsorship.declineInvitation'

  constructor(private readonly repository: ISponsorInvitationRepository) {}

  async execute(
    command: DeclineInvitationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate token
    if (!command.token) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invitation token is required'
        )
      )
    }

    // 2. Find the invitation by token
    const invitationResult = await this.repository.findByTokenString(command.token)
    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          'Invalid or expired invitation token'
        )
      )
    }

    const invitation = invitationResult.value

    // 3. Check if invitation is still pending
    if (!invitation.isPending) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This invitation has already been responded to'
        )
      )
    }

    // 4. Decline the invitation
    const declineResult = invitation.decline()
    if (!Result.isOk(declineResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          declineResult.error.message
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

    // Note: Notification to student should be triggered by domain event handler

    return Result.ok(undefined)
  }
}
