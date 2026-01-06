/**
 * Verification Statistics API Route
 *
 * GET /api/v2/verifications/statistics - Get verification statistics
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetVerificationStatisticsQuery } from '@/application/verification'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
  dateRangeSchema,
} from '../../_shared'

/**
 * GET /api/v2/verifications/statistics
 *
 * Get verification statistics (counts by status, tier, trends).
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(dateRangeSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetVerificationStatisticsQuery({
        from: params.startDate,
        to: params.endDate,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
