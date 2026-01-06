/**
 * Sponsor Verifications API Routes
 *
 * GET /api/v2/sponsor/verifications - List verifications for sponsored students
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorVerificationsQuery } from '@/application/verification/queries/get-sponsor-verifications'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'
import type { VerificationStatusType } from '@/domain/verification/value-objects/verification-status'

// Query schema for listing sponsor verifications
const listSponsorVerificationsSchema = paginationSchema.extend({
  status: z.enum(['pending', 'in_progress', 'passed', 'failed', 'expired', 'manual_review']).optional(),
  tier: z.enum(['ai_only', 'bank_confirmed', 'full']).optional(),
  studentId: z.string().uuid().optional(),
})

/**
 * GET /api/v2/sponsor/verifications
 *
 * List verifications for documents owned by sponsored students.
 * Only accessible to sponsors.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse(
        'Only sponsors can access this endpoint',
        'FORBIDDEN',
        403
      )
    }

    const params = validateQuery(listSponsorVerificationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Map API status to domain status
    let statusFilter: VerificationStatusType | undefined
    if (params.status) {
      statusFilter = params.status as VerificationStatusType
    }

    const result = await mediator.query(
      new GetSponsorVerificationsQuery(
        user.id,
        {
          status: statusFilter,
          tier: params.tier,
          studentId: params.studentId,
          page: params.page,
          limit: params.limit,
        }
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value
    if (!data || typeof data !== 'object' || !('items' in data) || !Array.isArray(data.items)) {
      return errorResponse('Invalid response from query', 'INTERNAL_ERROR', 500)
    }
    
    return paginatedResponse({
      items: data.items as unknown[],
      total: 'total' in data && typeof data.total === 'number' ? data.total : 0,
      page: params.page,
      limit: params.limit,
      hasMore: 'hasMore' in data && typeof data.hasMore === 'boolean' ? data.hasMore : false,
    })
  } catch (error) {
    return handleError(error)
  }
}

