/**
 * Reject Sponsorship API Route
 *
 * POST /api/v2/sponsorships/:id/reject - Reject a sponsorship offer
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RejectSponsorshipCommand } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  rejectSponsorshipSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/sponsorships/:id/reject
 *
 * Reject a pending sponsorship offer.
 * Only the student can reject a sponsorship.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json().catch(() => ({}))
    const data = validateBody(rejectSponsorshipSchema.optional().default({}), body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RejectSponsorshipCommand(id, user.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Sponsorship rejected' })
  } catch (error) {
    return handleError(error)
  }
}
