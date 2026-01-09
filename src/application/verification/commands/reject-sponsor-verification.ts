/**
 * Reject Sponsor Verification Command
 *
 * Allows a sponsor to reject a verification request for a sponsored student's document.
 * Verifies the sponsor-student relationship before allowing the action.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import { VerificationResult } from '@/domain/verification/value-objects/verification-result'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to reject a verification as a sponsor
 */
export class RejectSponsorVerificationCommand extends BaseCommand<void> {
  readonly commandType = 'verification.rejectSponsorVerification'

  constructor(
    readonly verificationId: string,
    readonly sponsorId: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectSponsorVerificationCommand
 */
export class RejectSponsorVerificationHandler
  implements ICommandHandler<RejectSponsorVerificationCommand, void>
{
  readonly handlesCommand = 'verification.rejectSponsorVerification'

  constructor(
    private readonly verificationRepository: IVerificationRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    command: RejectSponsorVerificationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate verification ID
    const verificationIdResult = VerificationId.create(command.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID format'
        )
      )
    }

    // 2. Validate sponsor ID
    const sponsorIdResult = UserId.create(command.sponsorId)
    if (!Result.isOk(sponsorIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid sponsor ID format'
        )
      )
    }

    // 3. Validate reason
    if (!command.reason || command.reason.trim().length < 10) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Rejection reason is required (minimum 10 characters)'
        )
      )
    }

    // 4. Load verification
    const verification = await this.verificationRepository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Verification not found: ${command.verificationId}`
        )
      )
    }

    // 5. Verify sponsor has active sponsorship with the student
    const sponsorshipsResult = await this.sponsorshipRepository.findBySponsorId(
      sponsorIdResult.value.value,
      {
        filters: {
          status: 'accepted',
        },
        page: 1,
        limit: 1000,
      }
    )

    const hasActiveSponsorship = sponsorshipsResult.sponsorships.some(
      (sponsorship) => sponsorship.studentId.value === verification.studentId.value
    )

    if (!hasActiveSponsorship) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have an active sponsorship with this student'
        )
      )
    }

    // 6. Reject verification (domain operation)
    const verificationResult = VerificationResult.create({
      isSuccess: false,
      message: command.reason.trim() || 'Sponsor verification rejected',
      verifiedAt: new Date(),
    })
    verification.fail(verificationResult)

    // 7. Save changes
    await this.verificationRepository.save(verification)

    return Result.ok(undefined)
  }
}

