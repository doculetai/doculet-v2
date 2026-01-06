/**
 * Can Afford API Route
 *
 * GET /api/v2/wallet/can-afford - Check if user can afford an operation
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CanAffordQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const canAffordQuerySchema = z.object({
  amountKobo: z.coerce.number().int().positive('Amount must be positive'),
})

/**
 * GET /api/v2/wallet/can-afford
 *
 * Check if the current user can afford an operation.
 * Returns affordability details including shortfall if any.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(canAffordQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new CanAffordQuery(user.id, params.amountKobo)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
