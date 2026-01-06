/**
 * Wallet Balance API Route
 *
 * GET /api/v2/wallet/balance - Get wallet balance summary
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetWalletBalanceQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  withCacheHeaders,
} from '../../_shared'

/**
 * GET /api/v2/wallet/balance
 *
 * Get a lightweight balance summary for the current user's wallet.
 * Useful for displaying balance in navigation/headers.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetWalletBalanceQuery(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = successResponse(result.value)
    // Add cache headers (60s cache for wallet balance)
    return withCacheHeaders(response, {
      maxAge: 60,
      staleWhileRevalidate: 120,
      public: false, // Private cache (user-specific data)
    })
  } catch (error) {
    return handleError(error)
  }
}
