/**
 * Unread Count API Route
 *
 * GET /api/v2/notifications/unread-count - Get unread notification count
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetUnreadCountQuery } from '@/application/notification'
import {
  requireAuth,
  handleError,
  successResponse,
} from '../../_shared'

/**
 * GET /api/v2/notifications/unread-count
 *
 * Get the count of unread in-app notifications.
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetUnreadCountQuery(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
