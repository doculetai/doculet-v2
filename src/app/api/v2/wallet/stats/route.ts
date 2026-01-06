/**
 * Wallet Stats API Route
 *
 * GET /api/v2/wallet/stats - Get wallet statistics (admin)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetWalletStatsQuery } from '@/application/payment'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * GET /api/v2/wallet/stats
 *
 * Get aggregate wallet statistics.
 * Admin only operation.
 */
export async function GET(req: NextRequest) {
  try {
    // Admin only operation
    await requireRole(req, 'admin')

    const mediator = await getMediator()
    const result = await mediator.query(new GetWalletStatsQuery())

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
