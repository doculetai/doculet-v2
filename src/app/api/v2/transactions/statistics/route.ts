/**
 * Transaction Statistics API Route
 *
 * GET /api/v2/transactions/statistics - Get transaction statistics
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetTransactionStatsQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
  dateRangeSchema,
} from '../../_shared'

/**
 * GET /api/v2/transactions/statistics
 *
 * Get transaction statistics for the current user.
 * Optional date range filtering.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const { startDate, endDate } = validateQuery(dateRangeSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetTransactionStatsQuery(user.id, startDate, endDate)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
