/**
 * Bank Account Statistics API Route
 *
 * GET /api/v2/banking/statistics - Get user's banking statistics
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetBankAccountStatsQuery } from '@/application/banking'
import {
  requireAuth,
  handleError,
  successResponse,
} from '../../_shared'

/**
 * GET /api/v2/banking/statistics
 *
 * Get statistics about the user's bank accounts.
 * Includes counts by status and total statements.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(new GetBankAccountStatsQuery(user.id))

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
