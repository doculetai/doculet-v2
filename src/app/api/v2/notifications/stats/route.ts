/**
 * Notification Stats API Route
 *
 * GET /api/v2/notifications/stats - Get notification statistics
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetNotificationStatsQuery } from '@/application/notification'
import {
  requireAuth,
  handleError,
  successResponse,
} from '../../_shared'

/**
 * GET /api/v2/notifications/stats
 *
 * Get notification statistics for the authenticated user.
 *
 * Returns stats including:
 * - total: Total notifications
 * - pending: Pending notifications
 * - queued: Queued notifications
 * - sent: Sent notifications
 * - delivered: Delivered notifications
 * - failed: Failed notifications
 * - cancelled: Cancelled notifications
 * - byChannel: Counts by channel (email, sms, in_app, push)
 * - byPriority: Counts by priority (low, normal, high, critical)
 * - deliveryRate: Percentage of successful deliveries
 * - averageAttempts: Average delivery attempts
 *
 * @returns NotificationStatsDTO
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetNotificationStatsQuery(user.id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse(result.value)
  } catch (error) {
    return handleError(error)
  }
}
