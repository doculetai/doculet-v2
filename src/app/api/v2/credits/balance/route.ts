/**
 * Credit Balance API Route
 *
 * GET /api/v2/credits/balance - Get user's credit balance
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetCreditBalanceQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  withCacheHeaders,
} from '@/app/api/v2/_shared'

/**
 * GET /api/v2/credits/balance
 *
 * Get total active credit balance for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new GetCreditBalanceQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = successResponse(result.value)
    return withCacheHeaders(response, {
      maxAge: 10, // 10 seconds (balance changes frequently)
      staleWhileRevalidate: 30,
      public: false,
    })
  } catch (error) {
    return handleError(error)
  }
}

