/**
 * Cancel Enrollment API Route
 *
 * POST /api/v2/enrollments/:id/cancel - Cancel/withdraw from enrollment
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CancelEnrollmentCommand } from '@/application/university/commands'
import {
  requireAuth,
  successWithMessage,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

const cancelEnrollmentSchema = z.object({
  reason: z.string().min(10).max(1000).optional(),
})

/**
 * POST /api/v2/enrollments/:id/cancel
 *
 * Cancel/withdraw from an enrollment.
 * Only the enrolled student can cancel their enrollment.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Body is optional
    let reason: string | undefined
    try {
      const body = await req.json()
      const data = validateBody(cancelEnrollmentSchema, body)
      reason = data.reason
    } catch {
      // No body is ok - reason is optional
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new CancelEnrollmentCommand(
        id,
        user.id,
        'student', // Initiated by student via this route
        reason
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ cancelled: true }, 'Enrollment cancelled')
  } catch (error) {
    return handleError(error)
  }
}
