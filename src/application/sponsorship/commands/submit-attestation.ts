/**
 * Submit Attestation Command
 *
 * Sponsor signs and submits an attestation.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'

/**
 * Command to submit (sign) an attestation
 */
export class SubmitAttestationCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.submitAttestation'

  constructor(
    readonly attestationId: string,
    readonly sponsorId: string,
    readonly ipAddress?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for SubmitAttestationCommand
 */
export class SubmitAttestationHandler
  implements ICommandHandler<SubmitAttestationCommand, void>
{
  readonly handlesCommand = 'sponsorship.submitAttestation'

  constructor(private readonly repository: IAttestationRepository) {}

  async execute(
    command: SubmitAttestationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate inputs
    if (!command.attestationId || !command.sponsorId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Attestation ID and Sponsor ID are required'
        )
      )
    }

    // 2. Find the attestation
    const id = AttestationId.fromString(command.attestationId)
    const attestationResult = await this.repository.findById(id)

    if (!Result.isOk(attestationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Attestation not found: ${command.attestationId}`
        )
      )
    }

    const attestation = attestationResult.value

    // 3. Verify the sponsor is authorized
    if (attestation.sponsorId.value !== command.sponsorId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Only the designated sponsor can sign this attestation'
        )
      )
    }

    // 4. Check if attestation is expired
    if (attestation.isExpired) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This attestation has expired'
        )
      )
    }

    // 5. Sign the attestation
    const signResult = attestation.sign(command.sponsorId, command.ipAddress)

    if (!Result.isOk(signResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          signResult.error.message
        )
      )
    }

    // 6. Save the updated attestation
    const saveResult = await this.repository.update(attestation)
    if (!Result.isOk(saveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.PERSISTENCE_ERROR,
          saveResult.error.message
        )
      )
    }

    // Note: Fraud check and notification should be triggered by domain event handler

    return Result.ok(undefined)
  }
}
