/**
 * Event Bus Interface
 *
 * Defines the contract for domain event publishing and subscription.
 * Following Clean Architecture principles, this interface belongs in the
 * application layer and is implemented by infrastructure.
 *
 * The event bus enables loose coupling between domain aggregates and
 * their side effects (notifications, projections, external integrations).
 */

import type { DomainEvent } from '@/domain/shared/entities'

// ============================================================================
// Types
// ============================================================================

/**
 * Event handler function type
 *
 * Handlers are async functions that process domain events.
 * They should be idempotent as events may be delivered more than once.
 */
export type EventHandler<T extends DomainEvent = DomainEvent> = (
  event: T
) => Promise<void>

/**
 * Subscription options for event handlers
 */
export interface SubscriptionOptions {
  /**
   * Handler priority (higher values execute first)
   * Default: 0
   */
  priority?: number
}

/**
 * Represents an active event subscription
 */
export interface EventSubscription {
  /**
   * Event type this subscription is for ('*' for all events)
   */
  readonly eventType: string

  /**
   * Unsubscribe from this event
   */
  unsubscribe(): void
}

// ============================================================================
// Event Bus Interface
// ============================================================================

/**
 * Event Bus Interface
 *
 * Provides publish-subscribe functionality for domain events.
 * Implementations may be synchronous (in-process) or asynchronous (message queue).
 */
export interface IEventBus {
  /**
   * Subscribe to a specific event type
   *
   * @param eventType - The event type to subscribe to (use '*' for all events)
   * @param handler - The handler function to execute when event is published
   * @param options - Optional subscription configuration
   * @returns Unsubscribe function to remove the subscription
   *
   * @example
   * ```typescript
   * const unsubscribe = eventBus.subscribe(
   *   'UserCreated',
   *   async (event) => {
   *     await sendWelcomeEmail(event.userId)
   *   },
   *   { priority: 10 }
   * )
   *
   * // Later, to unsubscribe:
   * unsubscribe()
   * ```
   */
  subscribe<T extends DomainEvent>(
    eventType: string,
    handler: EventHandler<T>,
    options?: SubscriptionOptions
  ): () => void

  /**
   * Publish a single domain event to all subscribers
   *
   * @param event - The domain event to publish
   * @throws May throw if a handler fails and continueOnError is false
   *
   * @example
   * ```typescript
   * await eventBus.publish(userCreatedEvent)
   * ```
   */
  publish<T extends DomainEvent>(event: T): Promise<void>

  /**
   * Publish multiple domain events in sequence
   *
   * Events are published in order, maintaining causality.
   *
   * @param events - Array of domain events to publish
   * @throws May throw if a handler fails and continueOnError is false
   *
   * @example
   * ```typescript
   * const events = aggregate.domainEvents
   * await eventBus.publishAll(events)
   * aggregate.clearDomainEvents()
   * ```
   */
  publishAll<T extends DomainEvent>(events: T[]): Promise<void>

  /**
   * Clear all subscriptions
   *
   * Primarily used for testing to reset state between tests.
   */
  clear(): void

  /**
   * Get the number of handlers registered for an event type
   *
   * @param eventType - Optional event type. If not provided, returns total count.
   * @returns Number of registered handlers
   */
  getHandlerCount(eventType?: string): number
}
