/**
 * Terminate Sponsorship Command
 *
 * Either party can terminate an active sponsorship.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to terminate a sponsorship
 */
export class TerminateSponsorshipCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.terminate'

  constructor(
    readonly sponsorshipId: string,
    readonly terminatedBy: string,
    readonly reason?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for TerminateSponsorshipCommand
 */
export class TerminateSponsorshipHandler
  implements ICommandHandler<TerminateSponsorshipCommand, void>
{
  readonly handlesCommand = 'sponsorship.terminate'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    command: TerminateSponsorshipCommand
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

    // 2. Verify the user is authorized (student or sponsor)
    const isStudent = sponsorship.studentId.value === command.terminatedBy
    const isSponsor = sponsorship.sponsorId.value === command.terminatedBy
    if (!isStudent && !isSponsor) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the student or sponsor can terminate this sponsorship'
        )
      )
    }

    // 3. Revoke the sponsorship
    const revokeResult = sponsorship.revoke(command.terminatedBy)
    if (!Result.isOk(revokeResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          revokeResult.error.message
        )
      )
    }

    // 4. Add termination reason to notes
    if (command.reason) {
      const terminatedByRole = isStudent ? 'Student' : 'Sponsor'
      sponsorship.addNotes(`${terminatedByRole} terminated: ${command.reason}`, command.terminatedBy)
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
