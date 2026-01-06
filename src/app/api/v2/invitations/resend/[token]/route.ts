/**
 * Resend Invitation API Route
 *
 * POST /api/v2/invitations/resend/:token - Resend an invitation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ResendInvitationCommand } from '@/application/sponsorship'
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
 * POST /api/v2/invitations/resend/:token
 *
 * Resend an invitation email.
 * Only the student who sent the invitation can resend it.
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
      new ResendInvitationCommand(token, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Invitation resent' })
  } catch (error) {
    return handleError(error)
  }
}
