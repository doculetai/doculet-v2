/**
 * Complete Reservation API Route
 *
 * POST /api/v2/wallet/reservations/[id]/complete - Complete a reservation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CompleteReservationCommand } from '@/application/payment'
import {
  requireAuth,
  noContentResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  completeReservationSchema,
} from '../../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/wallet/reservations/[id]/complete
 *
 * Complete a credit reservation, converting reserved credits to a debit.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    // Get transactionId from request body
    const body = await req.json()
    const data = validateBody(completeReservationSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CompleteReservationCommand(user.id, id, data.transactionId ?? id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return noContentResponse()
  } catch (error) {
    return handleError(error)
  }
}
