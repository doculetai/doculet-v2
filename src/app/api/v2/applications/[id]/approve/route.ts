/**
 * Approve Application API Route
 *
 * POST /api/v2/applications/:id/approve - Approve an application
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ApproveApplicationCommand } from '@/application/university/commands'
import {
  requireRole,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  approveApplicationSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/applications/:id/approve
 *
 * Approve a university application.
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
    const data = validateBody(approveApplicationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ApproveApplicationCommand(
        id,
        user.id,
        data.conditions,
        data.enrollmentDeadlineDays
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ approved: true }, 'Application approved successfully')
  } catch (error) {
    return handleError(error)
  }
}
