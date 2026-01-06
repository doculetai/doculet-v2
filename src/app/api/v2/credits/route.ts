/**
 * Credits API Route
 *
 * GET /api/v2/credits - Get user's credits
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUserCreditsQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  withCacheHeaders,
} from '../_shared'

/**
 * GET /api/v2/credits
 *
 * Get all credits for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserCreditsQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = successResponse(result.value)
    return withCacheHeaders(response, {
      maxAge: 30, // 30 seconds
      staleWhileRevalidate: 60,
      public: false,
    })
  } catch (error) {
    return handleError(error)
  }
}

