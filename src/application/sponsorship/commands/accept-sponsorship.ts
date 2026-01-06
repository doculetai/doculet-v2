/**
 * Accept Sponsorship Command
 *
 * Sponsor accepts a pending sponsorship offer.
 * Note: In this flow, the sponsor is accepting a sponsorship created by a student.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to accept a sponsorship
 */
export class AcceptSponsorshipCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.accept'

  constructor(
    readonly sponsorshipId: string,
    readonly sponsorId: string,
    readonly invitationId?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for AcceptSponsorshipCommand
 */
export class AcceptSponsorshipHandler
  implements ICommandHandler<AcceptSponsorshipCommand, void>
{
  readonly handlesCommand = 'sponsorship.accept'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    command: AcceptSponsorshipCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Find the sponsorship
    const id = SponsorshipId.fromString(command.sponsorshipId)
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

    // 2. Verify the sponsor is authorized
    if (sponsorship.sponsorId.value !== command.sponsorId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the sponsor can accept this sponsorship'
        )
      )
    }

    // 3. Accept the sponsorship
    const acceptResult = sponsorship.accept(command.invitationId)
    if (!Result.isOk(acceptResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          acceptResult.error.message
        )
      )
    }

    // 4. Save the updated sponsorship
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
