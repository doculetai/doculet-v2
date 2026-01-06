/**
 * Subscription Plans API Route
 *
 * GET /api/v2/subscriptions/plans - Get available subscription plans
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetAvailablePlansQuery } from '@/application/payment'
import {
  optionalAuth,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * GET /api/v2/subscriptions/plans
 *
 * Get all available subscription plans.
 * This endpoint is public but returns different data for authenticated users.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await optionalAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetAvailablePlansQuery(user?.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
