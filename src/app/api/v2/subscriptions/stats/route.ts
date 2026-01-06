/**
 * Subscription Stats API Route
 *
 * GET /api/v2/subscriptions/stats - Get subscription statistics (admin)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSubscriptionStatsQuery } from '@/application/payment'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * GET /api/v2/subscriptions/stats
 *
 * Get aggregate subscription statistics.
 * Admin only operation.
 */
export async function GET(req: NextRequest) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')

    const mediator = await getMediator()
    const result = await mediator.query(new GetSubscriptionStatsQuery())

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
