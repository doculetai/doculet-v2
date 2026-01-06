/**
 * Recent Transactions API Route
 *
 * GET /api/v2/transactions/recent - Get recent transactions
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetRecentTransactionsQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const recentTransactionsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
})

/**
 * GET /api/v2/transactions/recent
 *
 * Get recent transactions for the current user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(recentTransactionsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetRecentTransactionsQuery(user.id, params.limit)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ transactions: result.value })
  } catch (error) {
    return handleError(error)
  }
}
