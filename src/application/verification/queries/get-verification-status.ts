/**
 * Get Verification Status Query
 *
 * Quick status check for a verification - lighter than full details.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { VerificationId } from '@/domain/verification/value-objects/verification-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { VerificationStatusDTO } from '../dto'
import { mapVerificationToStatusDTO } from './mappers'

/**
 * Query to get verification status
 */
export class GetVerificationStatusQuery extends BaseQuery<VerificationStatusDTO> {
  readonly queryType = 'verification.getStatus'

  constructor(
    readonly verificationId: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetVerificationStatusQuery
 */
export class GetVerificationStatusHandler
  implements IQueryHandler<GetVerificationStatusQuery, VerificationStatusDTO>
{
  readonly handlesQuery = 'verification.getStatus'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetVerificationStatusQuery
  ): Promise<Result<VerificationStatusDTO, ApplicationError>> {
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

    // 3. Map to status DTO and return
    return Result.ok(mapVerificationToStatusDTO(verification))
  }
}
