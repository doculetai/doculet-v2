/**
 * Pending Reviews API Route
 *
 * GET /api/v2/verifications/pending-reviews - Get verifications pending manual review
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPendingReviewsQuery } from '@/application/verification'
import {
  requireRole,
  handleError,
  paginatedResponse,
  validateQuery,
  paginationSchema,
} from '../../_shared'
import { z } from 'zod'

const querySchema = paginationSchema.extend({
  tier: z.enum(['ai_only', 'bank_confirmed', 'full']).optional(),
  sortBy: z.enum(['createdAt', 'riskLevel']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'), // Oldest first by default
})

/**
 * GET /api/v2/verifications/pending-reviews
 *
 * Get verifications that are flagged for manual review.
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(querySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPendingReviewsQuery({
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: paginatedResult.items,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}
