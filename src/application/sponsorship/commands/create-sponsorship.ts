/**
 * Create Sponsorship Command
 *
 * Creates a new sponsorship relationship between a sponsor and student.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Sponsorship } from '@/domain/sponsorship/aggregates/sponsorship'
import { SponsorRelationship, type SponsorRelationshipType } from '@/domain/sponsorship/value-objects/sponsor-relationship'
import { CommitmentAmount } from '@/domain/sponsorship/value-objects/commitment-amount'
import { CommitmentPeriod, type CommitmentPeriodType } from '@/domain/sponsorship/value-objects/commitment-period'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

export interface CommitmentInput {
  amountCents: number
  currency: string
  period: CommitmentPeriodType
}

/**
 * Command to create a new sponsorship
 */
export class CreateSponsorshipCommand extends BaseCommand<string> {
  readonly commandType = 'sponsorship.create'

  constructor(
    readonly sponsorId: string,
    readonly studentId: string,
    readonly relationship: SponsorRelationshipType,
    readonly createdBy: string,
    readonly commitment?: CommitmentInput,
    readonly invitationId?: string,
    readonly notes?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateSponsorshipCommand
 */
export class CreateSponsorshipHandler
  implements ICommandHandler<CreateSponsorshipCommand, string>
{
  readonly handlesCommand = 'sponsorship.create'

  constructor(private readonly repository: ISponsorshipRepository) {}

  async execute(
    command: CreateSponsorshipCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate IDs
    if (!command.sponsorId || !command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsor ID and Student ID are required'
        )
      )
    }

    // 2. Prevent self-sponsorship
    if (command.sponsorId === command.studentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'A user cannot sponsor themselves'
        )
      )
    }

    // 3. Check for existing sponsorship
    const existingResult = await this.repository.existsBetween(
      command.studentId,
      command.sponsorId
    )
    if (existingResult) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'A sponsorship already exists between these users'
        )
      )
    }

    // 4. Create relationship value object
    const relationshipResult = SponsorRelationship.create(command.relationship)
    if (!Result.isOk(relationshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid relationship: ${relationshipResult.error.message}`
        )
      )
    }

    // 5. Create commitment if provided
    let commitmentAmount: CommitmentAmount | undefined
    let commitmentPeriod: CommitmentPeriod | undefined
    if (command.commitment) {
      const amountResult = CommitmentAmount.fromCents(command.commitment.amountCents)
      if (!Result.isOk(amountResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid commitment amount: ${amountResult.error.message}`
          )
        )
      }
      commitmentAmount = amountResult.value

      const periodResult = CommitmentPeriod.create(command.commitment.period)
      if (!Result.isOk(periodResult)) {
        return Result.fail(
          new ApplicationError(
            AppErrorCodes.APP_VALIDATION_ERROR,
            `Invalid commitment period: ${periodResult.error.message}`
          )
        )
      }
      commitmentPeriod = periodResult.value
    }

    // 6. Create UserId value objects
    const studentIdResult = UserId.create(command.studentId)
    if (!Result.isOk(studentIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid student ID: ${studentIdResult.error.message}`
        )
      )
    }

    const sponsorIdResult = UserId.create(command.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          `Invalid sponsor ID: ${sponsorIdResult.error.message}`
        )
      )
    }

    // 7. Create the sponsorship aggregate
    const sponsorshipResult = Sponsorship.create({
      studentId: studentIdResult.value,
      sponsorId: sponsorIdResult.value,
      relationship: relationshipResult.value,
      commitmentAmount,
      commitmentPeriod,
      invitationId: command.invitationId,
      notes: command.notes,
    })

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          sponsorshipResult.error.message
        )
      )
    }

    // 8. Save the sponsorship
    const saveResult = await this.repository.save(sponsorshipResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    return Result.ok(sponsorshipResult.value.id.value)
  }
}
