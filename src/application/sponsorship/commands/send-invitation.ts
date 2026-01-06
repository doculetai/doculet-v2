/**
 * Send Invitation Command
 *
 * Student sends an invitation to a potential sponsor.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Email } from '@/domain/shared/value-objects/email'
import { SponsorInvitation } from '@/domain/sponsorship/aggregates/sponsor-invitation'
import { SponsorRelationship, type SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import type { ISponsorInvitationRepository } from '@/domain/sponsorship/repositories/invitation-repository'

/**
 * Command to send a sponsor invitation
 */
export class SendInvitationCommand extends BaseCommand<string> {
  readonly commandType = 'sponsorship.sendInvitation'

  constructor(
    readonly studentId: string,
    readonly sponsorName: string,
    readonly sponsorEmail: string,
    readonly relationship: SponsorRelationshipType,
    readonly message?: string,
    readonly expiryDays?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SendInvitationCommand
 */
export class SendInvitationHandler
  implements ICommandHandler<SendInvitationCommand, string>
{
  readonly handlesCommand = 'sponsorship.sendInvitation'

  constructor(private readonly repository: ISponsorInvitationRepository) {}

  async execute(
    command: SendInvitationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Create UserId value object
    const studentIdResult = UserId.create(command.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid student ID: ${studentIdResult.error.message}`
        )
      )
    }

    // 2. Create Email value object
    const emailResult = Email.create(command.sponsorEmail)
    if (!Result.isOk(emailResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid email: ${emailResult.error.message}`
        )
      )
    }

    // 3. Validate sponsor name
    if (!command.sponsorName || command.sponsorName.trim().length < 2) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor name is required (minimum 2 characters)'
        )
      )
    }

    // 4. Check for existing pending invitation
    const hasPending = await this.repository.hasPendingInvitation(
      command.studentId,
      command.sponsorEmail
    )
    if (hasPending) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A pending invitation already exists for this sponsor'
        )
      )
    }

    // 5. Create relationship value object
    const relationshipResult = SponsorRelationship.create(command.relationship)
    if (!Result.isOk(relationshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid relationship: ${relationshipResult.error.message}`
        )
      )
    }

    // 6. Create the invitation aggregate
    const invitationResult = SponsorInvitation.create({
      studentId: studentIdResult.value,
      sponsorEmail: emailResult.value,
      sponsorName: command.sponsorName.trim(),
      relationship: relationshipResult.value,
      message: command.message?.trim(),
      expiryDays: command.expiryDays,
    })

    if (!Result.isOk(invitationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          invitationResult.error.message
        )
      )
    }

    // 7. Save the invitation
    const saveResult = await this.repository.save(invitationResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // Note: Email sending should be triggered by domain event handler

    return Result.ok(invitationResult.value.id.value)
  }
}
