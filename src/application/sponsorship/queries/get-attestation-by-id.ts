/**
 * Get Attestation By ID Query
 *
 * Retrieves full attestation details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { AttestationId } from '@/domain/sponsorship/value-objects/attestation-id'
import type { IAttestationRepository } from '@/domain/sponsorship/repositories/attestation-repository'
import type { AttestationDTO } from '../dto'
import { mapAttestationToDTO } from './mappers'

/**
 * Query to get an attestation by ID
 */
export class GetAttestationByIdQuery extends BaseQuery<AttestationDTO> {
  readonly queryType = 'sponsorship.getAttestationById'

  constructor(
    readonly attestationId: string,
    readonly requesterId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetAttestationByIdQuery
 */
export class GetAttestationByIdHandler
  implements IQueryHandler<GetAttestationByIdQuery, AttestationDTO>
{
  readonly handlesQuery = 'sponsorship.getAttestationById'

  constructor(private readonly repository: IAttestationRepository) {}

  async execute(
    query: GetAttestationByIdQuery
  ): Promise<Result<AttestationDTO, ApplicationError>> {
    // 1. Validate attestation ID
    if (!query.attestationId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Attestation ID is required'
        )
      )
    }

    // 2. Find the attestation
    const id = AttestationId.fromTrusted(query.attestationId)
    const attestationResult = await this.repository.findById(id)

    if (!Result.isOk(attestationResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.NOT_FOUND,
          `Attestation not found: ${query.attestationId}`
        )
      )
    }

    const attestation = attestationResult.value

    // 3. Verify requester has access (student or sponsor)
    if (
      attestation.studentId.value !== query.requesterId &&
      attestation.sponsorId.value !== query.requesterId
    ) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'You do not have access to this attestation'
        )
      )
    }

    // 4. Map to DTO and return
    return Result.ok(mapAttestationToDTO(attestation))
  }
}
