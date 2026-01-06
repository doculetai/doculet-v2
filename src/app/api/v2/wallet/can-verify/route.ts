/**
 * Can Verify API Route
 *
 * GET /api/v2/wallet/can-verify - Check if user can verify
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CanVerifyQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const canVerifyQuerySchema = z.object({
  costKobo: z.coerce.number().int().positive('Cost must be positive'),
})

/**
 * GET /api/v2/wallet/can-verify
 *
 * Check if the current user can verify (free or paid).
 * Returns verification eligibility details.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(canVerifyQuerySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new CanVerifyQuery(user.id, params.costKobo)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
