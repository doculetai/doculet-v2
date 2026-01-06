/**
 * Inngest Function: Process Outbox Events
 *
 * Periodically processes events from the outbox.
 * Runs every 10 seconds to ensure events are processed promptly.
 */

import { inngest } from '../index'
import { createAdminClient } from '@/infrastructure/persistence/supabase/client'
import { EventOutbox } from '@/infrastructure/events/outbox/event-outbox'
import { DeadLetterQueue } from '@/infrastructure/events/outbox/dead-letter-queue'
import { OutboxProcessor } from '@/infrastructure/events/outbox/outbox-processor'

/**
 * Process outbox events
 * This function runs periodically to process pending events
 */
export const processOutboxEvents = inngest.createFunction(
  {
    id: 'process-outbox-events',
    name: 'Process Outbox Events',
    retries: 3,
  },
  { cron: '*/10 * * * * *' }, // Every 10 seconds
  async ({ step }) => {
    const client = createAdminClient()
    const outbox = new EventOutbox(client)
    const dlq = new DeadLetterQueue(client)
    const processor = new OutboxProcessor(outbox, dlq, {
      batchSize: 100,
      concurrency: 5,
      storeEvents: true,
      useInngest: true,
    })

    const result = await step.run('process-events', async () => {
      return await processor.processPendingEvents()
    })

    return {
      processed: result.processed,
      failed: result.failed,
      timestamp: new Date().toISOString(),
    }
  }
)

