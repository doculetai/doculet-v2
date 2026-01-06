/**
 * Accept Sponsorship API Route
 *
 * POST /api/v2/sponsorships/:id/accept - Accept a sponsorship offer
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { AcceptSponsorshipCommand } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/sponsorships/:id/accept
 *
 * Accept a pending sponsorship offer.
 * Only the student can accept a sponsorship.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new AcceptSponsorshipCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Sponsorship accepted' })
  } catch (error) {
    return handleError(error)
  }
}
