/**
 * Set Auto Renew API Route
 *
 * POST /api/v2/subscriptions/[id]/auto-renew - Toggle auto-renewal
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { SetAutoRenewCommand } from '@/application/payment'
import {
  requireAuth,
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

const setAutoRenewSchema = z.object({
  autoRenew: z.boolean(),
})

interface RouteParams {
  params: Promise<{ id: string }>
}

/**
 * POST /api/v2/subscriptions/[id]/auto-renew
 *
 * Toggle auto-renewal for a subscription.
 */
export async function POST(req: NextRequest, { params }: RouteParams) {
  try {
    await requireAuth(req)
    const resolvedParams = await params
    const { id } = validateParams(paramsSchema, resolvedParams)
    const body = await req.json()
    const data = validateBody(setAutoRenewSchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new SetAutoRenewCommand(id, data.autoRenew)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({
      message: data.autoRenew
        ? 'Auto-renewal enabled'
        : 'Auto-renewal disabled',
      autoRenew: data.autoRenew,
    })
  } catch (error) {
    return handleError(error)
  }
}
