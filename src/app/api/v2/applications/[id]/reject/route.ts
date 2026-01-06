/**
 * Reject Application API Route
 *
 * POST /api/v2/applications/:id/reject - Reject an application
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RejectApplicationCommand } from '@/application/university/commands'
import {
  requireRole,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  rejectApplicationSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/applications/:id/reject
 *
 * Reject a university application.
 * Requires university admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole(req, 'university')

    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(rejectApplicationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RejectApplicationCommand(
        id,
        user.id,
        data.reason
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ rejected: true }, 'Application rejected')
  } catch (error) {
    return handleError(error)
  }
}
