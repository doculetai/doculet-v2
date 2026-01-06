/**
 * Mark All Notifications as Read API Route
 *
 * POST /api/v2/notifications/read-all - Mark all notifications as read
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { MarkAllAsReadCommand } from '@/application/notification'
import {
  requireAuth,
  handleError,
  successWithMessage,
} from '../../_shared'

/**
 * POST /api/v2/notifications/read-all
 *
 * Mark all notifications as read for the current user.
 */
export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.send(
      new MarkAllAsReadCommand(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage(
      { markedCount: result.value },
      `${result.value} notification(s) marked as read`
    )
  } catch (error) {
    return handleError(error)
  }
}
