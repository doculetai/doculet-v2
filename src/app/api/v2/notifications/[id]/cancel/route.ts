/**
 * Cancel Notification API Route
 *
 * POST /api/v2/notifications/[id]/cancel - Cancel a pending notification
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { CancelNotificationCommand } from '@/application/notification'
import {
  requireAuth,
  handleError,
  successWithMessage,
  validateParams,
  validateBody,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

const cancelBodySchema = z.object({
  reason: z.string().max(500).optional(),
})

/**
 * POST /api/v2/notifications/[id]/cancel
 *
 * Cancel a pending notification before delivery.
 * Only non-terminal notifications can be cancelled.
 *
 * Request body:
 * - reason: string (optional, max 500 chars)
 *
 * @returns { success: true, message: string }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    // Parse body - allow empty body
    let body = {}
    try {
      body = await req.json()
    } catch {
      // Empty body is valid
    }
    const data = validateBody(cancelBodySchema, body)

    const mediator = await getMediator()
    const result = await mediator.send(
      new CancelNotificationCommand(id, user.id, data.reason)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ success: true }, 'Notification cancelled')
  } catch (error) {
    return handleError(error)
  }
}
