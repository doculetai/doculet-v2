/**
 * Sponsor Invitations API Routes
 *
 * GET /api/v2/sponsor/invitations - List invitations received by a sponsor
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetSponsorInvitationsQuery } from '@/application/sponsorship'
import {
  requireAuth,
  handleError,
  validateQuery,
  paginationSchema,
  paginatedResponse,
  errorResponse,
} from '../../_shared'
import { z } from 'zod'

// Query schema for listing sponsor invitations
const listSponsorInvitationsSchema = paginationSchema.extend({
  status: z.enum(['pending', 'accepted', 'declined', 'expired', 'cancelled']).optional(),
})

/**
 * GET /api/v2/sponsor/invitations
 *
 * List all invitations received by the authenticated sponsor.
 * Only accessible to sponsors.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    // Verify user is a sponsor
    if (user.role !== 'sponsor') {
      return errorResponse('Only sponsors can access this endpoint', 'FORBIDDEN', 403)
    }

    const params = validateQuery(listSponsorInvitationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()

    // Build filter options
    type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'expired' | 'cancelled'
    const filters: {
      status?: InvitationStatus | InvitationStatus[]
    } = {}

    if (params.status) {
      filters.status = params.status as InvitationStatus
    }

    const sort = {
      field: 'createdAt' as const,
      direction: 'desc' as const,
    }

    const result = await mediator.query(
      new GetSponsorInvitationsQuery(
        user.email,
        filters,
        sort,
        params.page,
        params.limit
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const data = result.value as { invitations: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: data.invitations,
      total: data.total,
      page: params.page,
      limit: params.limit,
      hasMore: data.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

