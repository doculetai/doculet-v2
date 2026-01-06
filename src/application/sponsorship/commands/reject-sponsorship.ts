/**
 * Reject Sponsorship Command
 *
 * Student declines a pending sponsorship offer.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to reject a sponsorship
 */
export class RejectSponsorshipCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.reject'

  constructor(
    readonly sponsorshipId: string,
    readonly studentId: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectSponsorshipCommand
 */
export class RejectSponsorshipHandler
  implements ICommandHandler<RejectSponsorshipCommand, void>
{
  readonly handlesCommand = 'sponsorship.reject'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    command: RejectSponsorshipCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find the sponsorship
    const id = SponsorshipId.fromTrusted(command.sponsorshipId)
    const sponsorshipResult = await this.repository.findById(id)

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Sponsorship not found: ${command.sponsorshipId}`
        )
      )
    }

    const sponsorship = sponsorshipResult.value

    // 2. Verify the student is authorized
    if (sponsorship.studentId.value !== command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the student can reject this sponsorship'
        )
      )
    }

    // 3. Decline the sponsorship
    const declineResult = sponsorship.decline(command.studentId)
    if (!Result.isOk(declineResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          declineResult.error.message
        )
      )
    }

    // 4. Optionally add reason to notes
    if (command.reason) {
      sponsorship.addNotes(`Declined: ${command.reason}`, command.studentId)
    }

    // 5. Save the updated sponsorship
    const saveResult = await this.repository.update(sponsorship)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(undefined)
  }
}
