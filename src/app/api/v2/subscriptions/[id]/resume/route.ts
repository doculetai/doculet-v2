/**
 * Resume Subscription API Route
 *
 * POST /api/v2/subscriptions/[id]/resume - Resume a paused subscription
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ResumeSubscriptionCommand } from '@/application/payment'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/resume
 *
 * Resume a paused subscription.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    const user = await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ResumeSubscriptionCommand(user.id, id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: 'Subscription resumed',
    })
  } catch (error) {
    return handleError(error)
  }
}
