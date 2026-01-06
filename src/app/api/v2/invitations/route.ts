/**
 * Invitation API Routes
 *
 * GET  /api/v2/invitations - List user's pending invitations
 * POST /api/v2/invitations - Send a new invitation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetPendingInvitationsQuery,
  SendInvitationCommand,
} from '@/application/sponsorship'
import {
  requireAuth,
  createdResponse,
  handleError,
  paginatedResponse,
  validateBody,
  validateQuery,
  sendInvitationSchema,
  listInvitationsQuerySchema,
} from '../_shared'

/**
 * GET /api/v2/invitations
 *
 * List pending invitations sent by the authenticated student.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listInvitationsQuerySchema, req.nextUrl.searchParams)

    // Include expired invitations if status filter includes 'expired'
    const includeExpired = params.status === 'expired'
    const sort = {
      field: params.sortBy as 'createdAt' | 'expiresAt' | 'status',
      direction: params.sortOrder,
    }

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPendingInvitationsQuery(user.id, includeExpired, sort, params.page, params.limit)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    // Type assertion for the result value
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

/**
 * POST /api/v2/invitations
 *
 * Send a new invitation to a potential sponsor.
 * Only students can send invitations.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(sendInvitationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new SendInvitationCommand(
        user.id, // studentId
        data.sponsorName,
        data.sponsorEmail,
        data.relationship,
        data.message,
        data.expiresInDays
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ id: result.value })
  } catch (error) {
    return handleError(error)
  }
}
