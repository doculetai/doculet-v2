/**
 * Pending Notifications API Route
 *
 * GET /api/v2/notifications/pending - Get pending notifications ready for delivery
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { GetPendingNotificationsQuery } from '@/application/notification'
import {
  requireRole,
  handleError,
  successResponse,
  validateQuery,
} from '../../_shared'
import { z } from 'zod'

// Query schema for pending notifications
const pendingNotificationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
  includeRetries: z.coerce.boolean().default(false),
})

/**
 * GET /api/v2/notifications/pending
 *
 * Get notifications that are ready to be sent.
 * This endpoint is intended for queue processors and admin use.
 *
 * Query params:
 * - limit: number (default: 50, max: 200)
 * - includeRetries: boolean (default: false)
 *
 * @returns { items: NotificationSummaryDTO[] }
 */
export async function GET(req: NextRequest) {
  try {
    // Only admins can access pending notifications queue
    await requireRole(req, 'admin')
    const params = validateQuery(pendingNotificationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    const result = await mediator.query(
      new GetPendingNotificationsQuery(params.limit, params.includeRetries)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successResponse({ items: result.value })
  } catch (error) {
    return handleError(error)
  }
}
