/**
 * Credit History API Route
 *
 * GET /api/v2/credits/history - Get paginated credit history
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetCreditHistoryQuery, CreditDTO } from '@/application/payment'
import { PaginatedResult } from '@/application/shared/cqrs/query'
import {
  requireAuth,
  paginatedResponse,
  handleError,
  validateQuery,
  paginationSchema,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Query schema
const creditHistorySchema = paginationSchema.extend({
  status: z.enum(['pending', 'active', 'expired', 'used']).optional(),
  source: z.enum(['purchase', 'subscription', 'referral', 'bonus']).optional(),
})

/**
 * GET /api/v2/credits/history
 *
 * Get paginated credit history for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(creditHistorySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const offset = (params.page - 1) * params.limit
    const result = await mediator.query(
      new GetCreditHistoryQuery(user.id, {
        status: params.status,
        source: params.source,
        limit: params.limit,
        offset,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Convert PaginatedResult to PaginatedData format expected by paginatedResponse
    const data = result.value as PaginatedResult<CreditDTO>
    return paginatedResponse({
      items: data.items,
      total: data.total,
      hasMore: data.hasMore,
      page: params.page,
      limit: params.limit,
    })
  } catch (error) {
    return handleError(error)
  }
}

