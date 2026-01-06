/**
 * Withdraw Application API Route
 *
 * POST /api/v2/applications/:id/withdraw - Withdraw an application
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { WithdrawApplicationCommand } from '@/application/university'
import {
  requireAuth,
  successResponse,
  handleError,
  validateParams,
  validateBody,
  uuidSchema,
  withdrawApplicationSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/applications/:id/withdraw
 *
 * Withdraw an application.
 * Only the student who owns the application can withdraw it.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Body is optional - may contain a reason
    let reason: string | undefined
    try {
      const body = await req.json()
      const data = validateBody(withdrawApplicationSchema, body)
      reason = data.reason
    } catch {
      // No body or invalid body - reason is optional
    }

    const mediator = await getMediator()
    const result = await mediator.send(
      new WithdrawApplicationCommand(id, user.id, reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ message: 'Application withdrawn successfully' })
  } catch (error) {
    return handleError(error)
  }
}
