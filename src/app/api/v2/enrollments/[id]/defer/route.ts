/**
 * Defer Enrollment API Route
 *
 * POST /api/v2/enrollments/:id/defer - Defer an enrollment
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { DeferEnrollmentCommand } from '@/application/university/commands'
import {
  requireAuth,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  intakeSeasonSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

const deferEnrollmentSchema = z.object({
  targetSeason: intakeSeasonSchema,
  targetYear: z.number().int().min(new Date().getFullYear()).max(new Date().getFullYear() + 3),
  reason: z.string().min(10).max(1000),
})

/**
 * POST /api/v2/enrollments/:id/defer
 *
 * Defer an enrollment to a future intake.
 * Only the enrolled student can request deferral.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)
    const body = await req.json()
    const data = validateBody(deferEnrollmentSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new DeferEnrollmentCommand(
        id,
        user.id,
        data.targetSeason,
        data.targetYear,
        data.reason
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ deferred: true }, 'Enrollment deferred successfully')
  } catch (error) {
    return handleError(error)
  }
}
