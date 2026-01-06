/**
 * Reject Attestation Command
 *
 * Admin rejects an attestation after review.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'

/**
 * Command to reject an attestation
 */
export class RejectAttestationCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.rejectAttestation'

  constructor(
    readonly attestationId: string,
    readonly reviewerId: string,
    readonly reason: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for RejectAttestationCommand
 */
export class RejectAttestationHandler
  implements ICommandHandler<RejectAttestationCommand, void>
{
  readonly handlesCommand = 'sponsorship.rejectAttestation'

  constructor(private readonly repository: IAttestationRepository) {}

  async execute(
    command: RejectAttestationCommand
  ): Promise<Result<void, ApplicationError>> {
    // 1. Validate inputs
    if (!command.attestationId || !command.reviewerId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Attestation ID and Reviewer ID are required'
        )
      )
    }

    if (!command.reason || command.reason.trim().length < 10) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'A rejection reason is required (minimum 10 characters)'
        )
      )
    }

    // 2. Find the attestation
    const id = AttestationId.fromTrusted(command.attestationId)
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

    // 3. Verify attestation is signed
    if (!attestation.isSigned) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Attestation must be signed before rejection'
        )
      )
    }

    // 4. Check if already processed
    if (attestation.isApproved || attestation.isRejected) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'This attestation has already been reviewed'
        )
      )
    }

    // 5. Reject the attestation
    const rejectResult = attestation.reject(command.reviewerId, command.reason.trim())
    if (!Result.isOk(rejectResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          rejectResult.error.message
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

    // Note: Notification to student/sponsor should be triggered by domain event handler

    return Result.ok(undefined)
  }
}
