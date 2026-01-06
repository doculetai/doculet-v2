/**
 * Verification Eligibility API Route
 *
 * GET /api/v2/wallet/eligibility - Check if user can perform verification
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CheckVerificationEligibilityQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

const querySchema = z.object({
  costKobo: z.coerce.number().int().positive().optional(),
})

/**
 * GET /api/v2/wallet/eligibility
 *
 * Check if the user is eligible to perform a verification.
 * Returns eligibility status based on free quota and available credits.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const { costKobo } = validateQuery(querySchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new CheckVerificationEligibilityQuery(user.id, costKobo)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
