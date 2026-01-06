/**
 * Mark Notification as Unread API Route
 *
 * POST /api/v2/notifications/[id]/unread - Mark notification as unread
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { MarkAsUnreadCommand } from '@/application/notification'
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

type Params = Promise<{ id: string }>

/**
 * POST /api/v2/notifications/[id]/unread
 *
 * Mark a notification as unread.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Params }
) {
  try {
    const user = await requireAuth(req)
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new MarkAsUnreadCommand(id, user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ success: true }, 'Notification marked as unread')
  } catch (error) {
    return handleError(error)
  }
}

