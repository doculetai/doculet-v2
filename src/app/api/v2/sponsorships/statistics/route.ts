/**
 * Sponsorship Statistics API Route
 *
 * GET /api/v2/sponsorships/statistics - Get sponsorship statistics
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorshipStatisticsQuery } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const querySchema = z.object({
  role: z.enum(['student', 'sponsor']).optional(),
})

/**
 * GET /api/v2/sponsorships/statistics
 *
 * Get sponsorship statistics for the authenticated user.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(querySchema, req.nextUrl.searchParams)

    // Determine role based on query param or user's primary role
    const role = params.role ?? (user.role === 'sponsor' ? 'sponsor' : 'student')

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetSponsorshipStatisticsQuery(user.id, role)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
