/**
 * Renew Subscription API Route
 *
 * POST /api/v2/subscriptions/[id]/renew - Renew a subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { RenewSubscriptionCommand } from '@/application/payment'
import {
  requireVerifiedEmail,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const renewSubscriptionSchema = z.object({
  newPeriodStart: z.string().datetime('Invalid period start date'),
  newPeriodEnd: z.string().datetime('Invalid period end date'),
  transactionId: uuidSchema.optional(),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/renew
 *
 * Renew a subscription for another billing period.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Require verified email for financial operations
    await requireVerifiedEmail(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(renewSubscriptionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new RenewSubscriptionCommand(
        id,
        new Date(data.newPeriodStart),
        new Date(data.newPeriodEnd),
        data.transactionId
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Subscription renewed successfully' })
  } catch (error) {
    return handleError(error)
  }
}
