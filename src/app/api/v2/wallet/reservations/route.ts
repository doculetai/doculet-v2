/**
 * Wallet Reservations API Routes
 *
 * GET  /api/v2/wallet/reservations - List active credit reservations
 * POST /api/v2/wallet/reservations - Create a new credit reservation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetWalletReservationsQuery,
  ReserveCreditsCommand,
} from '@/application/payment'
import {
  requireAuth,
  successResponse,
  createdResponse,
  handleError,
  validateBody,
  validateQuery,
  reserveCreditsSchema,
  listReservationsQuerySchema,
} from '../../_shared'

/**
 * GET /api/v2/wallet/reservations
 *
 * List credit reservations for the current user's wallet.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listReservationsQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    // GetWalletReservationsQuery: (userId, activeOnly?)
    // The status filter determines activeOnly - 'active' means activeOnly=true
    const activeOnly = params.status === 'active' ? true : params.status === undefined ? undefined : false
    const result = await mediator.query(
      new GetWalletReservationsQuery(user.id, activeOnly)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/wallet/reservations
 *
 * Create a credit reservation for a pending operation.
 * This temporarily holds credits until the operation completes or is cancelled.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const body = await req.json()
    const data = validateBody(reserveCreditsSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ReserveCreditsCommand(
        user.id,
        data.amountKobo,
        data.reason,
        data.operationType,
        data.referenceId,
        data.expiresInMinutes
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ reservationId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
