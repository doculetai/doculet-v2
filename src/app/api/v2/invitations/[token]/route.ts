/**
 * Invitation Detail API Route
 *
 * GET /api/v2/invitations/:token - Get invitation by token (public)
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetInvitationByTokenQuery } from '@/application/sponsorship'
import {
  successResponse,
  handleError,
  validateParams,
} from '../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  token: z.string().min(1, 'Token is required'),
})

/**
 * GET /api/v2/invitations/:token
 *
 * Get invitation details by token.
 * This is a public endpoint (no auth required) so sponsors can view
 * invitations before signing up.
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetInvitationByTokenQuery(token)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
