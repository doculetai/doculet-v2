/**
 * Decline Invitation API Route
 *
 * POST /api/v2/invitations/:token/decline - Decline an invitation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { DeclineInvitationCommand } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  token: z.string().min(1, 'Token is required'),
})

const bodySchema = z.object({
  reason: z.string().max(500).optional(),
})

/**
 * POST /api/v2/invitations/:token/decline
 *
 * Decline an invitation.
 * Requires authentication - the sponsor must be logged in.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { token } = validateParams(paramsSchema, await params)
    const body = await req.json().catch(() => ({}))
    const data = validateBody(bodySchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new DeclineInvitationCommand(token, user.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Invitation declined' })
  } catch (error) {
    return handleError(error)
  }
}
