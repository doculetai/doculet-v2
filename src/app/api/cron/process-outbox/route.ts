/**
 * Outbox Processing Cron Job
 *
 * API route for processing outbox events.
 * Can be called by:
 * - Vercel Cron Jobs
 * - Supabase Edge Functions
 * - External cron services
 *
 * GET /api/cron/process-outbox
 */

import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { EventOutbox } from '@/infrastructure/events/outbox/event-outbox'
import { DeadLetterQueue } from '@/infrastructure/events/outbox/dead-letter-queue'
import { OutboxProcessor } from '@/infrastructure/events/outbox/outbox-processor'

/**
 * Verify cron secret (if configured)
 */
function verifyCronSecret(request: NextRequest): boolean {
  const authHeader = request.headers.get('authorization')
  const cronSecret = process.env.CRON_SECRET

  if (!cronSecret) {
    // No secret configured - allow (for development)
    return true
  }

  if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
    return false
  }

  return true
}

/**
 * GET /api/cron/process-outbox
 *
 * Process pending events from the outbox
 */
export async function GET(request: NextRequest) {
  try {
    // Verify cron secret
    if (!verifyCronSecret(request)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const client = createAdminClient()
    const outbox = new EventOutbox(client)
    const dlq = new DeadLetterQueue(client)
    const processor = new OutboxProcessor(outbox, dlq, {
      batchSize: 100,
      concurrency: 5,
      storeEvents: true,
      useInngest: true,
    })

    const result = await processor.processPendingEvents()

    return NextResponse.json({
      success: true,
      processed: result.processed,
      failed: result.failed,
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('[OutboxProcessor] Error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

