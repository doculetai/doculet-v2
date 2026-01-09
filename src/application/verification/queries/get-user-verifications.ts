/**
 * Get User Verifications Query
 *
 * Retrieves all verifications for a specific user with pagination.
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError, AppErrorCodes } from '@/application/shared/errors'
import { Result } from '@/domain/shared/types'
import { UserId } from '@/domain/shared/value-objects/user-id'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { VerificationSummaryDTO } from '../dto'
import { mapVerificationToSummary } from './mappers'

/**
 * Response type for paginated verification list
 */
export interface UserVerificationsResponse {
  items: VerificationSummaryDTO[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

/**
 * Query to get all verifications for a user
 */
export class GetUserVerificationsQuery extends BaseQuery<UserVerificationsResponse> {
  readonly queryType = 'verification.getByUser'

  constructor(
    readonly userId: string,
    readonly page: number = 1,
    readonly limit: number = 20,
    readonly status?: string,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetUserVerificationsQuery
 */
export class GetUserVerificationsHandler
  implements IQueryHandler<GetUserVerificationsQuery, UserVerificationsResponse>
{
  readonly handlesQuery = 'verification.getByUser'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetUserVerificationsQuery
  ): Promise<Result<UserVerificationsResponse, ApplicationError>> {
    // 1. Validate user ID
    const userIdResult = UserId.create(query.userId)
    if (!Result.isOk(userIdResult)) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.APP_VALIDATION_ERROR,
          'Invalid user ID format'
        )
      )
    }

    // 2. Find all verifications for the user
    const result = await this.repository.findByUserId(
      userIdResult.value,
      { page: query.page, limit: query.limit }
    )

    // 3. Map to DTOs and return
    const summaries = result.data.map(mapVerificationToSummary)

    return Result.ok({
      items: summaries,
      total: result.pagination.total,
      page: result.pagination.page,
      limit: result.pagination.limit,
      hasMore: result.pagination.hasNext,
    })
  }
}
