/**
 * Get User Verifications Query
 *
 * Retrieves all verifications for a specific user.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import type { IIdentityVerificationRepository } from '@/domain/identity/repositories'
import type { IdentityVerificationSummaryDTO } from '../dto'
import { mapVerificationToSummaryDTO } from './mappers'

/**
 * Query to get all verifications for a user
 */
export class GetUserVerificationsQuery extends BaseQuery<IdentityVerificationSummaryDTO[]> {
  readonly queryType = 'identity.getUserVerifications'

  constructor(
    readonly userId: string,
    readonly options: {
      limit?: number
      offset?: number
      status?: string
    } = {},
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserVerificationsQuery
 */
export class GetUserVerificationsHandler
  implements IQueryHandler<GetUserVerificationsQuery, IdentityVerificationSummaryDTO[]>
{
  readonly handlesQuery = 'identity.getUserVerifications'

  constructor(private readonly repository: IIdentityVerificationRepository) {}

  async execute(
    query: GetUserVerificationsQuery
  ): Promise<Result<IdentityVerificationSummaryDTO[], ApplicationError>> {
    // 1. Validate user ID
    if (!query.userId) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'User ID is required'
        )
      )
    }

    // 2. Fetch verifications from repository using findMany with filters
    const result = await this.repository.findMany({
      userId: query.userId,
      status: query.options.status as 'pending' | 'in_progress' | 'completed' | 'failed' | 'expired' | undefined,
      limit: query.options.limit ?? 20,
      offset: query.options.offset ?? 0,
    })

    // 3. Map to DTOs
    const dtos = result.items.map(mapVerificationToSummaryDTO)

    return Result.ok(dtos)
  }
}
