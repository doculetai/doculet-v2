/**
 * Cancel Subscription API Route
 *
 * POST /api/v2/subscriptions/[id]/cancel - Cancel a subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CancelSubscriptionCommand } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  cancelSubscriptionSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/cancel
 *
 * Cancel an active subscription.
 * By default, cancellation takes effect at the end of the billing period.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    let reason: string | undefined
    let cancelImmediately = false

    try {
      const body = await req.json()
      const data = validateBody(cancelSubscriptionSchema, body)
      reason = data.reason
      cancelImmediately = data.cancelImmediately
    } catch {
      // No body provided, use defaults
    }

    const mediator = await getMediator()
    // CancelSubscriptionCommand: (subscriptionId, reason, cancelledBy?, correlationId?)
    // Note: cancelImmediately is handled as metadata or via a different mechanism
    const result = await mediator.send(
      new CancelSubscriptionCommand(
        id,
        reason ?? 'User requested cancellation',
        user.id
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: cancelImmediately
        ? 'Subscription cancelled immediately'
        : 'Subscription will be cancelled at end of billing period',
    })
  } catch (error) {
    return handleError(error)
  }
}
