/**
 * Create Attestation Command
 *
 * Creates an attestation request for a sponsor to sign.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { Attestation } from '@/domain/sponsorship/aggregates/attestation'
import { SponsorshipId } from '@/domain/sponsorship/value-objects/sponsorship-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { ISponsorshipRepository } from '@/domain/sponsorship/repositories/sponsorship-repository'

/**
 * Command to create an attestation
 */
export class CreateAttestationCommand extends BaseCommand<string> {
  readonly commandType = 'sponsorship.createAttestation'

  constructor(
    readonly sponsorshipId: string,
    readonly documentId: string,
    readonly requestedBy: string,
    readonly expiresInDays?: number,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for CreateAttestationCommand
 */
export class CreateAttestationHandler
  implements ICommandHandler<CreateAttestationCommand, string>
{
  readonly handlesCommand = 'sponsorship.createAttestation'

  constructor(
    private readonly attestationRepository: IAttestationRepository,
    private readonly sponsorshipRepository: ISponsorshipRepository
  ) {}

  async execute(
    command: CreateAttestationCommand
  ): Promise<Result<string, ApplicationError>> {
    // 1. Validate inputs
    if (!command.sponsorshipId || !command.documentId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Sponsorship ID and Document ID are required'
        )
      )
    }

    // 2. Find the sponsorship
    const sponsorshipId = SponsorshipId.fromString(command.sponsorshipId)
    const sponsorshipResult = await this.sponsorshipRepository.findById(sponsorshipId)

    if (!Result.isOk(sponsorshipResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Sponsorship not found: ${command.sponsorshipId}`
        )
      )
    }

    const sponsorship = sponsorshipResult.value

    // 3. Verify sponsorship is active
    if (!sponsorship.isActive) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Cannot create attestation for inactive sponsorship'
        )
      )
    }

    // 4. Verify requester is the student
    if (sponsorship.studentId.value !== command.requestedBy) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the student can request attestations'
        )
      )
    }

    // 5. Check for existing attestation for this document
    const existingAttestation = await this.attestationRepository.existsForSponsorshipAndDocument(
      sponsorshipId,
      command.documentId
    )
    if (existingAttestation) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.CONFLICT,
          'An attestation already exists for this document'
        )
      )
    }

    // 6. Create the attestation aggregate
    const attestationResult = Attestation.create({
      sponsorshipId: sponsorshipId,
      documentId: command.documentId,
      sponsorId: sponsorship.sponsorId,
      studentId: sponsorship.studentId,
      expiryDays: command.expiresInDays,
    })

    if (!Result.isOk(attestationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          attestationResult.error.message
        )
      )
    }

    // 7. Save the attestation
    const saveResult = await this.attestationRepository.save(attestationResult.value)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // Note: Notification to sponsor should be triggered by domain event handler

    return Result.ok(attestationResult.value.id.value)
  }
}
