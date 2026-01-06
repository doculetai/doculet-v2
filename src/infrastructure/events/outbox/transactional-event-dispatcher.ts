/**
 * Transactional Event Dispatcher
 *
 * Event dispatcher that uses the Outbox Pattern when a transaction is active.
 * Falls back to immediate dispatch when no transaction is active.
 */

import type { DomainEvent } from '@/domain/shared/entities'
import { eventBus } from '../event-bus'
import { eventStore } from '../event-store'
import { EventOutbox } from './event-outbox'
import type { IUnitOfWork } from '@/infrastructure/persistence/unit-of-work'
import { inngest } from '../../inngest'
import { INNGEST_EVENT_MAPPING } from '../../inngest/events'

// ============================================================================
// Transactional Event Dispatcher
// ============================================================================

export class TransactionalEventDispatcher {
  private readonly outbox: EventOutbox | null
  private readonly unitOfWork: IUnitOfWork | null

  constructor(outbox: EventOutbox | null = null, unitOfWork: IUnitOfWork | null = null) {
    this.outbox = outbox
    this.unitOfWork = unitOfWork
  }

  /**
   * Dispatch events - uses outbox if in transaction, otherwise immediate dispatch
   */
  async dispatch(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) {
      return
    }

    // If we're in a transaction, add events to outbox
    if (this.unitOfWork?.isActive() && this.outbox) {
      this.unitOfWork.addEvents(events)
      return
    }

    // Otherwise, dispatch immediately
    await this.dispatchImmediate(events)
  }

  /**
   * Dispatch events immediately (outside of transaction)
   */
  private async dispatchImmediate(events: DomainEvent[]): Promise<void> {
    // Store events if configured
    try {
      await eventStore.append(events)
    } catch (error) {
      console.error('[TransactionalEventDispatcher] Failed to store events:', error)
      // Continue with dispatch even if storage fails
    }

    // Publish to event bus
    for (const event of events) {
      await eventBus.publish(event)

      // Forward to Inngest if configured
      await this.forwardToInngest(event)
    }
  }

  /**
   * Forward event to Inngest
   */
  private async forwardToInngest(event: DomainEvent): Promise<void> {
    const inngestEventName = INNGEST_EVENT_MAPPING[event.eventType]

    if (!inngestEventName) {
      return
    }

    try {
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
    } catch (error) {
      console.error(`[TransactionalEventDispatcher] Failed to forward to Inngest: ${inngestEventName}`, error)
    }
  }

  /**
   * Extract event data for Inngest
   */
  private extractEventData(event: DomainEvent): Record<string, unknown> {
    const {
      eventId: _eventId,
      eventType: _eventType,
      aggregateId,
      aggregateType,
      version: _version,
      correlationId: _correlationId,
      causationId: _causationId,
      occurredAt: _occurredAt,
      ...data
    } = event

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
}

