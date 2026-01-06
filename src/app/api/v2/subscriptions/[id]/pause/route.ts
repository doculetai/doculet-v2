/**
 * Pause Subscription API Route
 *
 * POST /api/v2/subscriptions/[id]/pause - Pause a subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { PauseSubscriptionCommand } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  pauseSubscriptionSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/pause
 *
 * Pause an active subscription.
 * Optionally specify a resume date.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    let reason: string | undefined
    let resumeDate: Date | undefined

    try {
      const body = await req.json()
      const data = validateBody(pauseSubscriptionSchema, body)
      reason = data.reason
      resumeDate = data.resumeDate
    } catch {
      // No body provided, use defaults
    }

    const mediator = await getMediator()
    // PauseSubscriptionCommand: (subscriptionId, reason, resumeDate?, correlationId?)
    const result = await mediator.send(
      new PauseSubscriptionCommand(
        id,
        reason ?? 'User requested pause',
        resumeDate
      )
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: resumeDate
        ? `Subscription paused until ${resumeDate.toISOString()}`
        : 'Subscription paused',
    })
  } catch (error) {
    return handleError(error)
  }
}
