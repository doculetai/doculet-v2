/**
 * Cancel Reservation API Route
 *
 * POST /api/v2/wallet/reservations/[id]/cancel - Cancel a reservation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CancelReservationCommand } from '@/application/payment'
import {
  requireAuth,
  noContentResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  cancelReservationSchema,
} from '../../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/wallet/reservations/[id]/cancel
 *
 * Cancel a credit reservation, releasing the reserved credits.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    // Body is optional for cancellation
    let reason: string | undefined
    try {
      const body = await req.json()
      const data = validateBody(cancelReservationSchema.pick({ reason: true }), body)
      reason = data.reason
    } catch {
      // No body provided, proceed without reason
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new CancelReservationCommand(user.id, id, reason ?? 'Cancelled by user')
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
