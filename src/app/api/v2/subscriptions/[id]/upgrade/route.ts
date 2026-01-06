/**
 * Upgrade Subscription API Route
 *
 * POST /api/v2/subscriptions/[id]/upgrade - Upgrade a subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { UpgradeSubscriptionCommand } from '@/application/payment'
import {
  requireVerifiedEmail,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  subscriptionPlanTypeSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const upgradeSubscriptionSchema = z.object({
  newPlan: subscriptionPlanTypeSchema,
  effectiveDate: z.string().datetime('Invalid effective date'),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/upgrade
 *
 * Upgrade a subscription to a higher plan.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Require verified email for financial operations
    await requireVerifiedEmail(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(upgradeSubscriptionSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new UpgradeSubscriptionCommand(
        id,
        data.newPlan,
        new Date(data.effectiveDate)
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: `Subscription upgraded to ${data.newPlan} plan`,
    })
  } catch (error) {
    return handleError(error)
  }
}
