/**
 * Sponsor Analytics API Routes
 *
 * GET /api/v2/sponsor/analytics - Get comprehensive analytics for a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorAnalyticsQuery } from '@/application/sponsorship'
import {
  requireAuth,
  handleError,
  successResponse,
  errorResponse,
} from '../../_shared'

/**
 * GET /api/v2/sponsor/analytics
 *
 * Get comprehensive analytics for the authenticated sponsor.
 * Only accessible to sponsors.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const mediator = await getMediator()

    const result = await mediator.query(
      new GetSponsorAnalyticsQuery(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

