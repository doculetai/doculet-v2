/**
 * Event Dispatcher
 *
 * Coordinates the dispatch of domain events from aggregates.
 * Integrates with the event bus, event store, and Inngest for durable processing.
 *
 * Dispatch flow:
 * 1. Store events to database (if enabled) - audit trail
 * 2. Publish to in-process event bus - sync handlers (audit, projections)
 * 3. Send to Inngest (if enabled) - async durable handlers (notifications, payments)
 */

import type { DomainEvent } from '@/domain/shared/entities'
import { eventBus } from './event-bus'
import { eventStore } from './event-store'
import { inngest, INNGEST_EVENT_MAPPING } from '../inngest'

// ============================================================================
// Types
// ============================================================================

export interface EventDispatcherOptions {
  /** Store events before dispatching */
  storeEvents?: boolean
  /** Log dispatched events */
  logEvents?: boolean
  /** Forward events to Inngest for durable processing */
  useInngest?: boolean
}

// ============================================================================
// Event Dispatcher
// ============================================================================

class EventDispatcherImpl {
  private options: EventDispatcherOptions

  constructor(options: EventDispatcherOptions = {}) {
    this.options = {
      storeEvents: process.env.USE_EVENT_STORE === 'true' || process.env.NODE_ENV === 'production',
      logEvents: process.env.NODE_ENV === 'development',
      useInngest: process.env.USE_INNGEST !== 'false', // Enabled by default
      ...options,
    }
  }

  /**
   * Configure dispatcher options at runtime
   */
  configure(options: Partial<EventDispatcherOptions>): void {
    this.options = { ...this.options, ...options }
  }

  /**
   * Enable event storage
   */
  enableEventStorage(): void {
    this.options.storeEvents = true
  }

  /**
   * Disable event storage
   */
  disableEventStorage(): void {
    this.options.storeEvents = false
  }

  /**
   * Enable Inngest integration
   */
  enableInngest(): void {
    this.options.useInngest = true
  }

  /**
   * Disable Inngest integration
   */
  disableInngest(): void {
    this.options.useInngest = false
  }

  /**
   * Dispatch all pending events from an aggregate
   */
  async dispatchEventsFor(aggregate: { domainEvents: ReadonlyArray<DomainEvent>; clearDomainEvents(): void }): Promise<void> {
    const events = [...aggregate.domainEvents]

    if (events.length === 0) {
      return
    }

    if (this.options.logEvents) {
      console.warn(
        `[EventDispatcher] Dispatching ${events.length} events for ${aggregate.constructor.name}`
      )
    }

    // Store events first if configured (for event sourcing)
    if (this.options.storeEvents) {
      try {
        await eventStore.append(events)
      } catch (error) {
        console.error('[EventDispatcher] Failed to store events:', error)
        // Throw error instead of silently continuing - event storage is critical
        throw new Error(`Failed to store ${events.length} events: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    // Dispatch each event to the bus
    for (const event of events) {
      await this.dispatchEvent(event, false) // Skip individual storage
    }

    // Clear events from aggregate
    aggregate.clearDomainEvents()
  }

  /**
   * Dispatch a single event
   */
  async dispatchEvent(event: DomainEvent, store: boolean = true): Promise<void> {
    if (this.options.logEvents) {
      console.warn(`[EventDispatcher] Dispatching: ${event.eventType}`, {
        aggregateId: event.aggregateId,
        version: event.version,
      })
    }

    // Store event if configured and not already stored in batch
    if (store && this.options.storeEvents) {
      try {
        await eventStore.append([event])
      } catch (error) {
        console.error('[EventDispatcher] Failed to store event:', error)
        // Throw error instead of silently continuing - event storage is critical for audit trail
        throw new Error(`Failed to store event ${event.eventType}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }
    // Publish to in-process event bus (sync handlers)
    await eventBus.publish(event)

    // Forward to Inngest for durable processing (async handlers)
    if (this.options.useInngest) {
      await this.forwardToInngest(event)
    }
  }

  /**
   * Forward event to Inngest for durable processing
   */
  private async forwardToInngest(event: DomainEvent): Promise<void> {
    const inngestEventName = INNGEST_EVENT_MAPPING[event.eventType]

    if (!inngestEventName) {
      // Event type not configured for Inngest - skip
      return
    }

    try {
      // Use type assertion to handle dynamic event names
      // The event mapping ensures only valid events are sent
      await inngest.send({
        name: inngestEventName as 'doculet/user.registered',
        data: {
          eventId: event.eventId,
          ...this.extractEventData(event),
          occurredAt: event.occurredAt.toISOString(),
        } as Record<string, unknown>,
      } as Parameters<typeof inngest.send>[0])

      if (this.options.logEvents) {
        console.warn(`[EventDispatcher] Forwarded to Inngest: ${inngestEventName}`)
      }
    } catch (error) {
      // Log but don't fail - Inngest will handle retries internally
      console.error(`[EventDispatcher] Failed to forward to Inngest: ${inngestEventName}`, error)
    }
  }

  /**
   * Extract data from domain event for Inngest payload
   */
  private extractEventData(event: DomainEvent): Record<string, unknown> {
    // Remove base DomainEvent fields to get payload-specific data
    const { eventId: _eventId, eventType: _eventType, aggregateId, aggregateType, version: _version, correlationId: _correlationId, causationId: _causationId, occurredAt: _occurredAt, ...data } =
      event

    // Map aggregateId to the appropriate field based on aggregate type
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
   * Dispatch multiple events
   */
  async dispatchEvents(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) {
      return
    }

    // Store all events in batch if configured
    if (this.options.storeEvents) {
      try {
        await eventStore.append(events)
      } catch (error) {
        console.error('[EventDispatcher] Failed to store events:', error)
      }
    }

    // Dispatch each event to bus and Inngest
    for (const event of events) {
      // Publish to in-process event bus
      await eventBus.publish(event)

      // Forward to Inngest for durable processing
      if (this.options.useInngest) {
        await this.forwardToInngest(event)
      }
    }
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const eventDispatcher = new EventDispatcherImpl()

export type EventDispatcher = typeof eventDispatcher
