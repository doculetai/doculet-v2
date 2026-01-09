/**
 * Event Infrastructure
 *
 * Provides domain event dispatching and handling infrastructure.
 *
 * Key Components:
 * - Event Bus: In-process synchronous event dispatching
 * - Event Dispatcher: Coordinates event dispatch to bus, store, and Inngest
 * - Event Outbox: Transactional event publishing (outbox pattern)
 * - Repository Event Dispatcher: Bridge for repository event publishing
 *
 * Event Publishing Flow:
 * 1. Aggregate raises domain events during business operations
 * 2. Repository saves aggregate and registers with Unit of Work
 * 3. On UoW commit: events are added to outbox (transactional)
 * 4. Outbox Processor: background job publishes events from outbox
 * 5. Events are dispatched to event bus and Inngest
 */

// Event Bus (in-process synchronous)
export { eventBus, createEventBus, type EventBus, type EventHandler, type EventSubscription } from './event-bus'

// Event Bus Adapter (implements IEventBus interface from application layer)
export { EventBusAdapter, eventBusAdapter } from './event-bus-adapter'

// Event Dispatcher (coordinates dispatch to bus, store, Inngest)
export { eventDispatcher, type EventDispatcher } from './event-dispatcher'

// Repository Event Dispatcher (bridge for repository integration)
export {
  repositoryEventDispatcher,
  createRepositoryEventDispatcher,
} from './repository-event-dispatcher'

// Event Store (persistence for event sourcing)
export {
  eventStore,
  getEventStore,
  setEventStore,
  resetEventStore,
  createEventStore,
  InMemoryEventStore,
  SupabaseEventStore,
  type IEventStore,
  type StoredEvent,
} from './event-store'

// Event Upcaster (schema evolution)
export {
  eventUpcasterRegistry,
  EventUpcasterRegistry,
  registerUpcaster,
  upcastEvent,
  upcastEvents,
  type EventUpcaster,
} from './event-upcaster'

// Event Outbox Pattern (transactional event publishing)
export {
  EventOutbox,
  DeadLetterQueue,
  type OutboxEvent,
  type OutboxEventInsert,
  type DeadLetterQueueEvent,
  type DeadLetterQueueEventInsert,
} from './outbox'

// Outbox Processor (background event publishing)
export {
  OutboxProcessor,
  type OutboxProcessorOptions,
} from './outbox/outbox-processor'

// Transactional Event Dispatcher (UoW integration)
export { TransactionalEventDispatcher } from './outbox/transactional-event-dispatcher'

// Event Handlers
export {
  registerAllEventHandlers,
  registerAuditHandlers,
  registerNotificationHandlers,
  registerPaymentHandlers,
  registerDisbursementHandlers,
  setAuditService,
  setNotificationService,
  setWalletService,
  setDisbursementNotificationService,
  setDisbursementAnalyticsService,
  type NotificationPayload,
  type NotificationChannel,
} from './handlers'
