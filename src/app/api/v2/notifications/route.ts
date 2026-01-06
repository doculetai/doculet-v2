/**
 * Notifications API Routes
 *
 * GET  /api/v2/notifications - List user's notifications with pagination
 * POST /api/v2/notifications - Mark all notifications as read
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import {
  GetUserNotificationsQuery,
  MarkAllAsReadCommand,
} from '@/application/notification'
import {
  requireAuth,
  handleError,
  paginatedResponse,
  successWithMessage,
  validateQuery,
  paginationSchema,
} from '../_shared'
import { z } from 'zod'

// Query schema for listing notifications
const listNotificationsSchema = paginationSchema.extend({
  type: z.enum(['verification', 'document', 'payment', 'sponsorship', 'system']).optional(),
  priority: z.enum(['low', 'normal', 'high', 'critical']).optional(),
  unreadOnly: z.coerce.boolean().optional(),
  sortBy: z.enum(['createdAt', 'priority', 'status']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
})

/**
 * GET /api/v2/notifications
 *
 * List all notifications for the authenticated user.
 * Supports pagination, filtering by type/priority, and sorting.
 *
 * Query params:
 * - page: number (default: 1)
 * - limit: number (default: 20, max: 100)
 * - type: 'verification' | 'document' | 'payment' | 'sponsorship' | 'system'
 * - priority: 'low' | 'normal' | 'high' | 'critical'
 * - unreadOnly: boolean
 * - sortBy: 'createdAt' | 'priority' | 'status'
 * - sortOrder: 'asc' | 'desc'
 *
 * @returns { items, total, page, limit, hasMore }
 */
export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req)
    const params = validateQuery(listNotificationsSchema, req.nextUrl.searchParams)

    const mediator = await getMediator()
    // Note: unreadOnly filter not yet supported in query options
    const result = await mediator.query(
      new GetUserNotificationsQuery(user.id, {
        page: params.page,
        limit: params.limit,
        priority: params.priority,
        sortField: params.sortBy,
        sortDirection: params.sortOrder,
      })
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    const paginatedResult = result.value as { items: unknown[]; total: number; hasMore: boolean }
    return paginatedResponse({
      items: paginatedResult.items,
      total: paginatedResult.total,
      page: params.page,
      limit: params.limit,
      hasMore: paginatedResult.hasMore,
    })
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v2/notifications
 *
 * Mark all notifications as read for the authenticated user.
 *
 * @returns { markedCount: number, message: string }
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
