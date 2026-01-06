/**
 * Event Bus
 *
 * In-process synchronous event bus for domain event dispatching.
 * Implements a simple publish-subscribe pattern.
 */

import type { DomainEvent } from '@/domain/shared/entities'

// ============================================================================
// Types
// ============================================================================

export type EventHandler<T extends DomainEvent = DomainEvent> = (event: T) => Promise<void>

export interface EventSubscription {
  eventType: string | '*'
  handler: EventHandler
  priority: number
}

export interface EventBusOptions {
  /** Whether to continue processing handlers after an error */
  continueOnError?: boolean
  /** Maximum time to wait for a handler (ms) */
  handlerTimeout?: number
  /** Enable debug logging */
  debug?: boolean
}

// ============================================================================
// Event Bus Implementation
// ============================================================================

class EventBusImpl {
  private subscriptions: Map<string, EventSubscription[]> = new Map()
  private wildcardSubscriptions: EventSubscription[] = []
  private options: Required<EventBusOptions>

  constructor(options: EventBusOptions = {}) {
    this.options = {
      continueOnError: true,
      handlerTimeout: 30000,
      debug: process.env.NODE_ENV === 'development',
      ...options,
    }
  }

  /**
   * Subscribe to a specific event type
   */
  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: EventHandler<T>,
    priority: number = 0
  ): () => void {
    const subscription: EventSubscription = {
      eventType,
      handler: handler as EventHandler,
      priority,
    }

    if (eventType === '*') {
      this.wildcardSubscriptions.push(subscription)
      this.wildcardSubscriptions.sort((a, b) => b.priority - a.priority)
      return () => {
        const index = this.wildcardSubscriptions.indexOf(subscription)
        if (index > -1) this.wildcardSubscriptions.splice(index, 1)
      }
    }

    const existing = this.subscriptions.get(eventType) ?? []
    existing.push(subscription)
    existing.sort((a, b) => b.priority - a.priority)
    this.subscriptions.set(eventType, existing)

    // Return unsubscribe function
    return () => {
      const subs = this.subscriptions.get(eventType)
      if (subs) {
        const index = subs.indexOf(subscription)
        if (index > -1) subs.splice(index, 1)
      }
    }
  }

  /**
   * Publish an event to all subscribers
   */
  async publish<T extends DomainEvent>(event: T): Promise<void> {
    const eventType = event.eventType
    const handlers = this.getHandlersForEvent(eventType)

    if (handlers.length === 0) {
      if (this.options.debug) {
        console.warn(`[EventBus] No handlers for event: ${eventType}`)
      }
      return
    }

    if (this.options.debug) {
      console.warn(`[EventBus] Publishing event: ${eventType} to ${handlers.length} handlers`)
    }

    const errors: Error[] = []

    for (const { handler } of handlers) {
      try {
        await this.executeWithTimeout(
          handler(event),
          this.options.handlerTimeout,
          `Handler timeout for event: ${eventType}`
        )
      } catch (error) {
        const err = error instanceof Error ? error : new Error(String(error))
        errors.push(err)

        console.error(`[EventBus] Handler error for ${eventType}:`, err)

        if (!this.options.continueOnError) {
          throw err
        }
      }
    }

    if (errors.length > 0 && !this.options.continueOnError) {
      throw new AggregateError(errors, `Multiple handlers failed for event: ${eventType}`)
    }
  }

  /**
   * Publish multiple events
   */
  async publishAll<T extends DomainEvent>(events: T[]): Promise<void> {
    for (const event of events) {
      await this.publish(event)
    }
  }

  /**
   * Clear all subscriptions
   */
  clear(): void {
    this.subscriptions.clear()
    this.wildcardSubscriptions = []
  }

  /**
   * Get handler count for debugging
   */
  getHandlerCount(eventType?: string): number {
    if (!eventType) {
      let count = this.wildcardSubscriptions.length
      for (const subs of this.subscriptions.values()) {
        count += subs.length
      }
      return count
    }
    return (this.subscriptions.get(eventType)?.length ?? 0) + this.wildcardSubscriptions.length
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  private getHandlersForEvent(eventType: string): EventSubscription[] {
    const specific = this.subscriptions.get(eventType) ?? []
    const all = [...specific, ...this.wildcardSubscriptions]
    return all.sort((a, b) => b.priority - a.priority)
  }

  private async executeWithTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    message: string
  ): Promise<T> {
    let timeoutId: NodeJS.Timeout | undefined

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error(message)), timeoutMs)
    })

    try {
      return await Promise.race([promise, timeoutPromise])
    } finally {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId)
      }
    }
  }
}

// ============================================================================
// Singleton Export
// ============================================================================

export const eventBus = new EventBusImpl()

// For testing - create a new instance
export function createEventBus(options?: EventBusOptions): EventBusImpl {
  return new EventBusImpl(options)
}

export type EventBus = typeof eventBus
