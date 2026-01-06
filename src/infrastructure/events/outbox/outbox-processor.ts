/**
 * Outbox Processor
 *
 * Background job that processes events from the outbox.
 * Should be run periodically (e.g., every 5-10 seconds) to process pending events.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { EventOutbox } from './event-outbox'
import { DeadLetterQueue } from './dead-letter-queue'
import { eventBus } from '../event-bus'
import { eventStore } from '../event-store'
import { inngest, INNGEST_EVENT_MAPPING } from '../../inngest'

// ============================================================================
// Types
// ============================================================================

export interface OutboxProcessorOptions {
  /** Maximum number of events to process per batch */
  batchSize?: number
  /** Maximum number of concurrent event processing */
  concurrency?: number
  /** Enable event storage */
  storeEvents?: boolean
  /** Enable Inngest forwarding */
  useInngest?: boolean
  /** Enable debug logging */
  debug?: boolean
}

// ============================================================================
// Outbox Processor
// ============================================================================

export class OutboxProcessor {
  private readonly outbox: EventOutbox
  private readonly options: Required<OutboxProcessorOptions>
  private processing: boolean = false

  constructor(
    outbox: EventOutbox,
    _dlq: DeadLetterQueue, // Reserved for future dead letter queue implementation
    options: OutboxProcessorOptions = {}
  ) {
    this.outbox = outbox
    this.options = {
      batchSize: options.batchSize ?? 100,
      concurrency: options.concurrency ?? 5,
      storeEvents: options.storeEvents ?? true,
      useInngest: options.useInngest ?? true,
      debug: options.debug ?? process.env.NODE_ENV === 'development',
    }
  }

  /**
   * Process pending events from the outbox
   */
  async processPendingEvents(): Promise<{ processed: number; failed: number }> {
    if (this.processing) {
      if (this.options.debug) {
        console.warn('[OutboxProcessor] Already processing, skipping')
      }
      return { processed: 0, failed: 0 }
    }

    this.processing = true

    try {
      // Get pending events
      const pendingResult = await this.outbox.getPendingEvents(this.options.batchSize)
      if (!Result.isOk(pendingResult)) {
        console.error('[OutboxProcessor] Failed to get pending events:', pendingResult.error)
        return { processed: 0, failed: 0 }
      }

      const events = pendingResult.value
      if (events.length === 0) {
        return { processed: 0, failed: 0 }
      }

      if (this.options.debug) {
        console.warn(`[OutboxProcessor] Processing ${events.length} events`)
      }

      let processed = 0
      let failed = 0

      // Process events with concurrency limit
      const chunks = this.chunkArray(events, this.options.concurrency)
      for (const chunk of chunks) {
        const results = await Promise.allSettled(
          chunk.map((event) => this.processEvent(event))
        )

        for (const result of results) {
          if (result.status === 'fulfilled' && result.value) {
            processed++
          } else {
            failed++
          }
        }
      }

      if (this.options.debug) {
        console.warn(`[OutboxProcessor] Processed ${processed}, Failed ${failed}`)
      }

      return { processed, failed }
    } finally {
      this.processing = false
    }
  }

  /**
   * Process a single event
   */
  private async processEvent(outboxEvent: import('./event-outbox').OutboxEvent): Promise<boolean> {
    try {
      // Mark as processing
      await this.outbox.markAsProcessing(outboxEvent.eventId)

      // Deserialize event
      const event = this.outbox.deserializeEvent(outboxEvent)

      // Store event if configured
      if (this.options.storeEvents) {
        try {
          await eventStore.append([event])
        } catch (error) {
          console.error('[OutboxProcessor] Failed to store event:', error)
          // Continue processing even if storage fails
        }
      }

      // Publish to event bus (sync handlers)
      try {
        await eventBus.publish(event)
      } catch (error) {
        console.error('[OutboxProcessor] Failed to publish to event bus:', error)
        await this.outbox.markAsFailed(outboxEvent.eventId, error as Error, true)
        return false
      }

      // Forward to Inngest if configured
      if (this.options.useInngest) {
        try {
          await this.forwardToInngest(event)
        } catch (error) {
          console.error('[OutboxProcessor] Failed to forward to Inngest:', error)
          // Don't fail the whole operation - Inngest will retry
        }
      }

      // Mark as processed
      await this.outbox.markAsProcessed(outboxEvent.eventId)

      return true
    } catch (error) {
      console.error('[OutboxProcessor] Failed to process event:', error)
      const errorObj = error instanceof Error ? error : new Error('Unknown error')
      const failedResult = await this.outbox.markAsFailed(
        outboxEvent.eventId,
        errorObj,
        true
      )
      
      // If event exceeded max attempts, move to DLQ
      if (!Result.isOk(failedResult)) {
        // Already in DLQ or error moving to DLQ
        console.error('[OutboxProcessor] Failed to mark event as failed:', failedResult.error)
      }
      
      return false
    }
  }

  /**
   * Forward event to Inngest
   */
  private async forwardToInngest(event: DomainEvent): Promise<void> {
    const inngestEventName = INNGEST_EVENT_MAPPING[event.eventType]

    if (!inngestEventName) {
      // Event type not configured for Inngest - skip
      return
    }

    await inngest.send({
      name: inngestEventName as 'doculet/user.registered',
      data: {
        eventId: event.eventId,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        occurredAt: event.occurredAt.toISOString(),
        ...this.extractEventData(event),
      } as Record<string, unknown>,
    } as Parameters<typeof inngest.send>[0])
  }

  /**
   * Extract event data for Inngest
   */
  private extractEventData(event: DomainEvent): Record<string, unknown> {
    const { eventId: _eventId, eventType: _eventType, aggregateId, aggregateType, version: _version, correlationId: _correlationId, causationId: _causationId, occurredAt: _occurredAt, ...data } =
      event

    const idFieldMap: Record<string, string> = {
      User: 'userId',
      Document: 'documentId',
      Verification: 'verificationId',
      Subscription: 'subscriptionId',
      Sponsorship: 'sponsorshipId',
      Application: 'applicationId',
      Transaction: 'transactionId',
    }

    const idField = idFieldMap[aggregateType] || 'aggregateId'

    return {
      [idField]: aggregateId,
      ...data,
    }
  }

  /**
   * Chunk array for concurrent processing
   */
  private chunkArray<T>(array: T[], size: number): T[][] {
    const chunks: T[][] = []
    for (let i = 0; i < array.length; i += size) {
      chunks.push(array.slice(i, i + size))
    }
    return chunks
  }
}

