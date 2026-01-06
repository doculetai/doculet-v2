/**
 * Refund Payment API Route
 *
 * POST /api/v2/payments/[reference]/refund - Refund a payment
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RefundPaymentCommand } from '@/application/payment'
import {
  requireAuth,
  requireRole,
  successResponse,
  handleError,
  validateBody,
  validateParams,
  refundPaymentSchema,
} from '@/app/api/v2/_shared'
import { z } from 'zod'

// Path params schema
const paymentParamsSchema = z.object({
  reference: z.string().min(1, 'Payment reference is required'),
})

/**
 * POST /api/v2/payments/[reference]/refund
 *
 * Refund a successful payment.
 * Requires admin role.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ reference: string }> }
) {
  try {
    const user = await requireAuth(req)
    await requireRole(req, 'admin')
    const { reference } = validateParams(paymentParamsSchema, await params)
    const body = validateBody(refundPaymentSchema, await req.json())

    const mediator = await getMediator()
    const result = await mediator.send(
      new RefundPaymentCommand(
        reference,
        body.reason,
        body.amountKobo,
        body.refundedBy || user.id
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}

