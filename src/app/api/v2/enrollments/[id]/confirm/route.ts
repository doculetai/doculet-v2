/**
 * Confirm Enrollment API Route
 *
 * POST /api/v2/enrollments/:id/confirm - Confirm/activate an enrollment
 */

import { NextRequest } from 'next/server'
import { z } from 'zod'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ConfirmEnrollmentCommand } from '@/application/university/commands'
import {
  requireAuth,
  successWithMessage,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/enrollments/:id/confirm
 *
 * Confirm and activate an enrollment.
 * Only the enrolled student can confirm their enrollment.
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
      new ConfirmEnrollmentCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ confirmed: true }, 'Enrollment confirmed and activated')
  } catch (error) {
    return handleError(error)
  }
}
