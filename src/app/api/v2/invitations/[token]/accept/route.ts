/**
 * Accept Invitation API Route
 *
 * POST /api/v2/invitations/:token/accept - Accept an invitation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { AcceptInvitationCommand } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  token: z.string().min(1, 'Token is required'),
})

/**
 * POST /api/v2/invitations/:token/accept
 *
 * Accept an invitation to become a sponsor.
 * Requires authentication - the sponsor must be logged in.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { token } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new AcceptInvitationCommand(token, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: 'Invitation accepted',
      sponsorshipId: result.value,
    })
  } catch (error) {
    return handleError(error)
  }
}
