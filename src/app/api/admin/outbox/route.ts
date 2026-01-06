/**
 * Outbox Management API Route
 *
 * GET /api/admin/outbox - Get outbox statistics and pending events
 * Admin only endpoint for monitoring outbox health
 */

import { NextRequest } from 'next/server'
import { Result } from '@/domain/shared/types'
import { requireRole } from '@/app/api/v2/_shared'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { EventOutbox } from '@/infrastructure/events/outbox/event-outbox'
import { DeadLetterQueue } from '@/infrastructure/events/outbox/dead-letter-queue'
import { successResponse, handleError } from '@/app/api/v2/_shared'

/**
 * GET /api/admin/outbox
 *
 * Get outbox statistics and health metrics
 */
export async function GET(req: NextRequest) {
  try {
    await requireRole(req, 'admin')

    const client = createAdminClient()
    const outbox = new EventOutbox(client)
    const dlq = new DeadLetterQueue(client)

    // Get pending events
    const pendingEventsResult = await outbox.getPendingEvents(1000)
    const pendingEvents = Result.isOk(pendingEventsResult) ? pendingEventsResult.value : []

    // Get unresolved DLQ events
    const dlqEventsResult = await dlq.getUnresolvedEvents(100)
    const dlqEvents = Result.isOk(dlqEventsResult) ? dlqEventsResult.value : []

    // Get statistics using service methods
    // Note: For accurate counts of all statuses, we'd need to add count methods to services
    // For now, we use approximate counts from fetched events
    const statsResult = await Promise.all([
      outbox.getPendingEvents(10000).then(r => Result.isOk(r) ? r.value.length : 0),
      dlq.getUnresolvedEvents(10000).then(r => Result.isOk(r) ? r.value.length : 0),
    ])
    
    // Use counts from services (approximate for large datasets)
    // TODO: Add count methods to EventOutbox for accurate statistics by status
    const totalPending = statsResult[0]
    const totalProcessing = 0 // Would need separate query or count method
    const totalProcessed = 0 // Would need separate query or count method
    const totalFailed = 0 // Would need separate query or count method
    const totalDLQ = statsResult[1]

    return successResponse({
      outbox: {
        pending: totalPending,
        processing: totalProcessing,
        processed: totalProcessed,
        failed: totalFailed,
        recentPending: pendingEvents.slice(0, 10).map((e) => ({
          eventId: e.eventId,
          eventType: e.eventType,
          aggregateId: e.aggregateId,
          attempts: e.attempts,
          createdAt: e.createdAt.toISOString(),
        })),
      },
      deadLetterQueue: {
        unresolved: totalDLQ,
        recent: dlqEvents.slice(0, 10).map((e) => ({
          eventId: e.eventId,
          eventType: e.eventType,
          failureReason: e.failureReason,
          lastError: e.lastError,
          attempts: e.attempts,
          createdAt: e.createdAt.toISOString(),
        })),
      },
      health: {
        status: totalPending > 1000 ? 'warning' : totalPending > 5000 ? 'critical' : 'healthy',
        dlqStatus: totalDLQ > 100 ? 'warning' : totalDLQ > 500 ? 'critical' : 'healthy',
      },
    })
  } catch (error) {
    return handleError(error)
  }
}
