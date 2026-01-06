/**
 * Get Verification By ID Query
 *
 * Retrieves full details of a single identity verification.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { IdentityVerificationId } from '@/domain/identity/value-objects'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IdentityVerificationDTO } from '../dto'
import { mapVerificationToDTO } from './mappers'

/**
 * Query to get a verification by ID
 */
export class GetVerificationByIdQuery extends BaseQuery<IdentityVerificationDTO> {
  readonly queryType = 'identity.getVerificationById'

  constructor(
    readonly verificationId: string,
    readonly requestingUserId?: string, // For authorization check
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetVerificationByIdQuery
 */
export class GetVerificationByIdHandler
  implements IQueryHandler<GetVerificationByIdQuery, IdentityVerificationDTO>
{
  readonly handlesQuery = 'identity.getVerificationById'

  constructor(private readonly repository: IIdentityVerificationRepository) {}

  async execute(
    query: GetVerificationByIdQuery
  ): Promise<Result<IdentityVerificationDTO, ApplicationError>> {
    // 1. Validate verification ID
    const idResult = IdentityVerificationId.create(query.verificationId)
    if (!Result.isOk(idResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID format'
        )
      )
    }

    // 2. Load verification
    const verification = await this.repository.findById(idResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${query.verificationId}`
        )
      )
    }

    // 3. Authorization check (if requestingUserId provided)
    if (query.requestingUserId && verification.userId !== query.requestingUserId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_UNAUTHORIZED,
          'Not authorized to view this verification'
        )
      )
    }

    // 4. Map to DTO
    const dto = mapVerificationToDTO(verification)

    return Result.ok(dto)
  }
}
