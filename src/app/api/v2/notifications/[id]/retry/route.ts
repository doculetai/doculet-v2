/**
 * Retry Notification API Route
 *
 * POST /api/v2/notifications/[id]/retry - Schedule notification for retry
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { getMediator } from '@/application/mediator-instance'
import { ScheduleRetryCommand } from '@/application/notification'
import {
  requireRole,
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
 * POST /api/v2/notifications/[id]/retry
 *
 * Schedule a failed notification for retry.
 * Uses exponential backoff based on priority settings.
 * Only admins can manually trigger retries.
 *
 * @returns { success: true, message: string }
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Only admins can manually trigger retries
    await requireRole(req, 'admin')
    const { id } = validateParams(paramsSchema, await params)

    const mediator = await getMediator()
    const result = await mediator.send(
      new ScheduleRetryCommand(id)
    )

    if (Result.isErr(result)) {
      return handleError(result.error)
    }

    return successWithMessage({ success: true }, 'Notification scheduled for retry')
  } catch (error) {
    return handleError(error)
  }
}
