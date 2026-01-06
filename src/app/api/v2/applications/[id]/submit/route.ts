/**
 * Submit Application API Route
 *
 * POST /api/v2/applications/:id/submit - Submit an application for review
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SubmitApplicationCommand } from '@/application/university'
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
 * POST /api/v2/applications/:id/submit
 *
 * Submit an application for review.
 * Only the student who owns the application can submit it.
 * Application must have at least one document attached.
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
      new SubmitApplicationCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Application submitted successfully' })
  } catch (error) {
    return handleError(error)
  }
}
