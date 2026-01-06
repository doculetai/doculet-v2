/**
 * Get Verification By ID Query
 *
 * Retrieves full verification details by ID.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { VerificationDTO } from '../dto'
import { mapVerificationToDTO } from './mappers'

/**
 * Query to get a verification by ID
 */
export class GetVerificationByIdQuery extends BaseQuery<VerificationDTO> {
  readonly queryType = 'verification.getById'

  constructor(
    readonly verificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetVerificationByIdQuery
 */
export class GetVerificationByIdHandler
  implements IQueryHandler<GetVerificationByIdQuery, VerificationDTO>
{
  readonly handlesQuery = 'verification.getById'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetVerificationByIdQuery
  ): Promise<Result<VerificationDTO, ApplicationError>> {
    // 1. Validate verification ID
    const verificationIdResult = VerificationId.create(query.verificationId)
    if (!Result.isOk(verificationIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid verification ID format'
        )
      )
    }

    // 2. Find the verification
    const verification = await this.repository.findById(verificationIdResult.value)
    if (!verification) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.HANDLER_NOT_FOUND,
          `Verification not found: ${query.verificationId}`
        )
      )
    }

    // 3. Map to DTO and return
    return Result.ok(mapVerificationToDTO(verification))
  }
}
