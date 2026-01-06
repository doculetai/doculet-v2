/**
 * Mark Notification as Read API Route
 *
 * POST /api/v2/notifications/[id]/read - Mark notification as read
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { MarkAsReadCommand } from '@/application/notification'
import {
  requireAuth,
  handleError,
  successWithMessage,
  validateParams,
  uuidSchema,
} from '../../../_shared'
import { z } from 'zod'

const paramsSchema = z.object({
  id: uuidSchema,
})

/**
 * POST /api/v2/notifications/[id]/read
 *
 * Mark a notification as read.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new MarkAsReadCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ success: true }, 'Notification marked as read')
  } catch (error) {
    return handleError(error)
  }
}
