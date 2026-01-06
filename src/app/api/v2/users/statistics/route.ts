/**
 * User Statistics API Route
 *
 * GET /api/v2/users/statistics - Get user statistics (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUserStatisticsQuery } from '@/application/user'
import {
  requireRole,
  successResponse,
  handleError,
} from '../../_shared'

/**
 * GET /api/v2/users/statistics
 *
 * Get user statistics (counts by role, status, activity).
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const mediator = await getMediator()
    const result = await mediator.query(new GetUserStatisticsQuery())

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
