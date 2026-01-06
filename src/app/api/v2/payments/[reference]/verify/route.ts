/**
 * Verify Payment API Route
 *
 * POST /api/v2/payments/[reference]/verify - Verify a payment transaction
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { VerifyPaymentCommand } from '@/application/payment'
import {
  successResponse,
  handleError,
  validateParams,
  optionalAuth,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Path params schema
const paymentParamsSchema = z.object({
  reference: z.string().min(1, 'Payment reference is required'),
})

/**
 * POST /api/v2/payments/[reference]/verify
 *
 * Verify a payment transaction with PayStack.
 * Can be called manually by user or by webhook.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  try {
    // Optional auth - webhooks can call this without auth
    const user = await optionalAuth(req)
    const { reference } = validateParams(paymentParamsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new VerifyPaymentCommand(reference, user?.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

