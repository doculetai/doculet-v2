/**
 * Approve Attestation Command
 *
 * Admin approves a signed attestation after review.
 */

import { BaseCommand, type ICommandHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'

/**
 * Command to approve an attestation
 */
export class ApproveAttestationCommand extends BaseCommand<void> {
  readonly commandType = 'sponsorship.approveAttestation'

  constructor(
    readonly attestationId: string,
    readonly reviewerId: string,
    readonly notes?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for ApproveAttestationCommand
 */
export class ApproveAttestationHandler
  implements ICommandHandler<ApproveAttestationCommand, void>
{
  readonly handlesCommand = 'sponsorship.approveAttestation'

  constructor(private readonly repository: IAttestationRepository) {}

  async execute(
    command: ApproveAttestationCommand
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

    // 3. Verify attestation is signed and ready for review
    if (!attestation.isSigned) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Attestation must be signed before approval'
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

    // 5. Approve the attestation
    const approveResult = attestation.approve(command.reviewerId, command.notes)
    if (!Result.isOk(approveResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          approveResult.error.message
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
