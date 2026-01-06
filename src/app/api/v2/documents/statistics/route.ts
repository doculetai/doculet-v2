/**
 * Document Statistics API Route
 *
 * GET /api/v2/documents/statistics - Get document statistics (admin only)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetDocumentStatisticsQuery } from '@/application/document'
import {
  requireRole,
  successResponse,
  handleError,
  validateQuery,
  dateRangeSchema,
} from '../../_shared'
import { z } from 'zod'

const statsQuerySchema = dateRangeSchema.extend({
  userId: z.string().uuid().optional(), // Filter by specific user
})

/**
 * GET /api/v2/documents/statistics
 *
 * Get document statistics (total counts, by type, by status, etc.)
 * Requires admin role.
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')
    const params = validateQuery(statsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetDocumentStatisticsQuery(
        params.userId ?? '',
        params.startDate,
        params.endDate
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
