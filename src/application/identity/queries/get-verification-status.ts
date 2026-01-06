/**
 * Get Verification Status Query
 *
 * Lightweight query for quick status polling without fetching full details.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { IdentityVerificationId } from '@/domain/identity/value-objects'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { VerificationStatusDTO } from '../dto'
import { mapVerificationToStatusDTO } from './mappers'

/**
 * Query to get verification status
 */
export class GetVerificationStatusQuery extends BaseQuery<VerificationStatusDTO> {
  readonly queryType = 'identity.getVerificationStatus'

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
  readonly handlesQuery = 'identity.getVerificationStatus'

  constructor(private readonly repository: IIdentityVerificationRepository) {}

  async execute(
    query: GetVerificationStatusQuery
  ): Promise<Result<VerificationStatusDTO, ApplicationError>> {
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

    // 3. Map to status DTO
    const dto = mapVerificationToStatusDTO(verification)

    return Result.ok(dto)
  }
}
