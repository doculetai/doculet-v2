/**
 * Get Pending Reviews Query
 *
 * Retrieves verifications flagged for manual review (admin functionality).
 */

import { BaseQuery, type IQueryHandler } from '@/application/shared/cqrs'
import { ApplicationError } from '@/application/shared/errors'
import { Result, type PaginationParams } from '@/domain/shared/types'
import { type PaginatedResult } from '@/application/shared/cqrs'
import type { IVerificationRepository } from '@/domain/verification/repositories'
import type { PendingReviewDTO } from '../dto'
import { mapVerificationToPendingReview } from './mappers'

/**
 * Query to get verifications pending review
 */
export class GetPendingReviewsQuery extends BaseQuery<PaginatedResult<PendingReviewDTO>> {
  readonly queryType = 'verification.getPendingReviews'

  constructor(
    readonly pagination?: PaginationParams,
    correlationId?: string
  ) {
    super(correlationId)
  }
}

/**
 * Handler for GetPendingReviewsQuery
 */
export class GetPendingReviewsHandler
  implements IQueryHandler<GetPendingReviewsQuery, PaginatedResult<PendingReviewDTO>>
{
  readonly handlesQuery = 'verification.getPendingReviews'

  constructor(private readonly repository: IVerificationRepository) {}

  async execute(
    query: GetPendingReviewsQuery
  ): Promise<Result<PaginatedResult<PendingReviewDTO>, ApplicationError>> {
    // 1. Fetch pending reviews with pagination
    const pagination = query.pagination ?? { page: 1, limit: 20 }
    const result = await this.repository.findPendingReview(pagination)

    // 2. Map to DTOs
    const items = result.data.map(mapVerificationToPendingReview)

    // 3. Return paginated result
    return Result.ok({
      items,
      total: result.pagination.total,
      hasMore: result.pagination.hasNext,
    })
  }
}
