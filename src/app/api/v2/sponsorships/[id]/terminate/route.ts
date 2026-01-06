/**
 * Terminate Sponsorship API Route
 *
 * POST /api/v2/sponsorships/:id/terminate - Terminate an active sponsorship
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { TerminateSponsorshipCommand } from '@/application/sponsorship'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  terminateSponsorshipSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/sponsorships/:id/terminate
 *
 * Terminate an active sponsorship.
 * Either the student or sponsor can terminate.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(terminateSponsorshipSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new TerminateSponsorshipCommand(id, user.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Sponsorship terminated' })
  } catch (error) {
    return handleError(error)
  }
}
