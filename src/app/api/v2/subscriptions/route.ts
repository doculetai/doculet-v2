/**
 * Subscriptions API Routes
 *
 * GET  /api/v2/subscriptions - Get current user's subscription
 * POST /api/v2/subscriptions - Create a new subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserSubscriptionQuery,
  CreateSubscriptionCommand,
} from '@/application/payment'
import {
  requireAuth,
  requireVerifiedEmail,
  successResponse,
  createdResponse,
  handleError,
  validateBody,
  createSubscriptionSchema,
} from '../_shared'

/**
 * GET /api/v2/subscriptions
 *
 * Get the current user's active subscription.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUserSubscriptionQuery(user.id)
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
 * POST /api/v2/subscriptions
 *
 * Create a new subscription for the current user.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireVerifiedEmail(req)
    const body = await req.json()
    const data = validateBody(createSubscriptionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CreateSubscriptionCommand(
        user.id,
        data.planType,
        data.billingCycle,
        data.autoRenew
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return createdResponse({ subscriptionId: result.value })
  } catch (error) {
    return handleError(error)
  }
}
