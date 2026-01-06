/**
 * Sponsor Disbursements API Routes
 *
 * GET /api/v2/sponsor/disbursements - List disbursements for a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorDisbursementsQuery } from '@/application/disbursement/queries'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'

const DISBURSEMENT_STATUSES = [
  'pending',
  'approved',
  'processing',
  'completed',
  'failed',
  'cancelled',
  'refunded',
] as const

const listSponsorDisbursementsSchema = paginationSchema.extend({
  status: z.enum(DISBURSEMENT_STATUSES).optional(),
  studentId: z.string().uuid().optional(),
})

/**
 * GET /api/v2/sponsor/disbursements
 *
 * List disbursements for the authenticated sponsor.
 * Supports filtering by status and student ID.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const params = validateQuery(listSponsorDisbursementsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    const result = await mediator.query(
      new GetSponsorDisbursementsQuery(user.id, {
        status: params.status,
        studentId: params.studentId,
        page: params.page,
        limit: params.limit,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: data.items,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

