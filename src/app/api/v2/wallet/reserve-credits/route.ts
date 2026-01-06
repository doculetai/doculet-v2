/**
 * Reserve Credits API Route
 *
 * POST /api/v2/wallet/reserve-credits - Reserve credits for an operation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ReserveCreditsCommand } from '@/application/payment'
import {
  requireVerifiedEmail,
  createdResponse,
  handleError,
  validateBody,
  reserveCreditsSchema,
} from '../../_shared'

/**
 * POST /api/v2/wallet/reserve-credits
 *
 * Reserve credits for a pending operation.
 * Returns reservation ID on success.
 */
export async function POST(req: NextRequest) {
  try {
    // Require verified email for financial operations
    const user = await requireVerifiedEmail(req)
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
