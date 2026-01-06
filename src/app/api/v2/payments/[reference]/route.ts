/**
 * Payment by Reference API Route
 *
 * GET /api/v2/payments/[reference] - Get payment by reference
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPaymentByReferenceQuery } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  withCacheHeaders,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Path params schema
const paymentParamsSchema = z.object({
  reference: z.string().min(1, 'Payment reference is required'),
})

/**
 * GET /api/v2/payments/[reference]
 *
 * Get payment details by reference.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { reference } = validateParams(paymentParamsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPaymentByReferenceQuery(reference, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const response = successResponse(result.value)
    return withCacheHeaders(response, {
      maxAge: 10,
      staleWhileRevalidate: 30,
      public: false, // Private cache
    })
  } catch (error) {
    return handleError(error)
  }
}

