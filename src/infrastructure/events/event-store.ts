/**
 * Event Store
 *
 * Provides persistence for domain events, enabling event sourcing patterns
 * and event history queries.
 *
 * Implementations:
 * - InMemoryEventStore: For development and testing
 * - SupabaseEventStore: For production with persistent storage
 */

import type { DomainEvent } from '@/domain/shared/entities'
import { createAdminClient, type SupabaseAdminClient } from '../persistence/supabase/client'
import { eventUpcasterRegistry } from './event-upcaster'

// ============================================================================
// Types
// ============================================================================

/**
 * Stored event record with metadata
 */
export interface StoredEvent {
  readonly id: string
  readonly eventId: string
  readonly eventType: string
  readonly aggregateId: string
  readonly aggregateType: string
  readonly version: number
  readonly payload: Record<string, unknown>
  readonly correlationId?: string
  readonly causationId?: string
  readonly occurredAt: Date
  readonly storedAt: Date
}

/**
 * Event Store interface for domain event persistence
 */
export interface IEventStore {
  /**
   * Append events to the store
   */
  append(events: DomainEvent[]): Promise<void>

  /**
   * Get all events for an aggregate, optionally from a specific version
   */
  getByAggregateId(aggregateId: string, fromVersion?: number): Promise<DomainEvent[]>

  /**
   * Get all events of a specific type, optionally since a date
   */
  getByEventType(eventType: string, since?: Date): Promise<DomainEvent[]>

  /**
   * Get all events since a specific date
   */
  getAllSince(since: Date): Promise<DomainEvent[]>
}

// ============================================================================
// In-Memory Event Store (Development)
// ============================================================================

/**
 * In-memory event store for development and testing
 *
 * Events are stored in memory and lost on restart.
 * Useful for local development and unit tests.
 */
export class InMemoryEventStore implements IEventStore {
  private events: StoredEvent[] = []
  private sequence = 0

  async append(events: DomainEvent[]): Promise<void> {
    const storedAt = new Date()

    for (const event of events) {
      const storedEvent: StoredEvent = {
        id: String(++this.sequence),
        eventId: event.eventId,
        eventType: event.eventType,
        aggregateId: event.aggregateId,
        aggregateType: event.aggregateType,
        version: event.version ?? 0,
        payload: this.serializeEvent(event),
        correlationId: event.correlationId,
        causationId: event.causationId,
        occurredAt: event.occurredAt,
        storedAt,
      }

      this.events.push(storedEvent)
    }
  }

  async getByAggregateId(aggregateId: string, fromVersion?: number): Promise<DomainEvent[]> {
    const events = this.events
      .filter((e) => e.aggregateId === aggregateId && (fromVersion === undefined || e.version >= fromVersion))
      .sort((a, b) => a.version - b.version)
      .map((e) => this.deserializeEvent(e))

    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  async getByEventType(eventType: string, since?: Date): Promise<DomainEvent[]> {
    const events = this.events
      .filter((e) => e.eventType === eventType && (since === undefined || e.occurredAt >= since))
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())
      .map((e) => this.deserializeEvent(e))

    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  async getAllSince(since: Date): Promise<DomainEvent[]> {
    const events = this.events
      .filter((e) => e.occurredAt >= since)
      .sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime())
      .map((e) => this.deserializeEvent(e))

    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  /**
   * Clear all events (for testing)
   */
  clear(): void {
    this.events = []
    this.sequence = 0
  }

  /**
   * Get total event count (for testing/debugging)
   */
  count(): number {
    return this.events.length
  }

  private serializeEvent(event: DomainEvent): Record<string, unknown> {
    // Handle events with toJSON method
    if ('toJSON' in event && typeof event.toJSON === 'function') {
      return event.toJSON() as Record<string, unknown>
    }
    // Fallback to spreading the event
    return { ...event }
  }

  private deserializeEvent(stored: StoredEvent): DomainEvent {
    return {
      eventId: stored.eventId,
      eventType: stored.eventType,
      aggregateId: stored.aggregateId,
      aggregateType: stored.aggregateType,
      version: stored.version,
      correlationId: stored.correlationId,
      causationId: stored.causationId,
      occurredAt: stored.occurredAt,
      ...stored.payload,
    } as DomainEvent
  }
}

// ============================================================================
// Supabase Event Store (Production)
// ============================================================================

/**
 * Database row type for domain_events table
 */
interface DomainEventRow {
  id: string
  event_id: string
  event_type: string
  aggregate_id: string
  aggregate_type: string
  version: number
  payload: Record<string, unknown>
  correlation_id: string | null
  causation_id: string | null
  occurred_at: string
  stored_at: string
}

/**
 * Supabase-backed event store for production use
 *
 * Stores events in a domain_events table with proper indexing
 * for efficient queries by aggregate, type, and time.
 */
export class SupabaseEventStore implements IEventStore {
  private client: SupabaseAdminClient
  private tableName = 'domain_events'

  constructor(client?: SupabaseAdminClient) {
    this.client = client ?? createAdminClient()
  }

  async append(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) {
      return
    }

    const storedAt = new Date().toISOString()
    const rows = events.map((event) => this.toRow(event, storedAt))

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (this.client as any).from(this.tableName).insert(rows)

    if (error) {
      console.error('[EventStore] Failed to append events:', error)
      throw new Error(`Failed to store events: ${error.message}`)
    }
  }

  async getByAggregateId(aggregateId: string, fromVersion?: number): Promise<DomainEvent[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (this.client as any).from(this.tableName)
      .select('*')
      .eq('aggregate_id', aggregateId)
      .order('version', { ascending: true })

    if (fromVersion !== undefined) {
      query = query.gte('version', fromVersion)
    }

    const { data, error } = await query

    if (error) {
      console.error('[EventStore] Failed to get events by aggregate:', error)
      throw new Error(`Failed to retrieve events: ${error.message}`)
    }

    const events = (data as DomainEventRow[]).map((row) => this.fromRow(row))
    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  async getByEventType(eventType: string, since?: Date): Promise<DomainEvent[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (this.client as any).from(this.tableName)
      .select('*')
      .eq('event_type', eventType)
      .order('occurred_at', { ascending: true })

    if (since !== undefined) {
      query = query.gte('occurred_at', since.toISOString())
    }

    const { data, error } = await query

    if (error) {
      console.error('[EventStore] Failed to get events by type:', error)
      throw new Error(`Failed to retrieve events: ${error.message}`)
    }

    const events = (data as DomainEventRow[]).map((row) => this.fromRow(row))
    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  async getAllSince(since: Date): Promise<DomainEvent[]> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (this.client as any).from(this.tableName)
      .select('*')
      .gte('occurred_at', since.toISOString())
      .order('occurred_at', { ascending: true })

    if (error) {
      console.error('[EventStore] Failed to get events since date:', error)
      throw new Error(`Failed to retrieve events: ${error.message}`)
    }

    const events = (data as DomainEventRow[]).map((row) => this.fromRow(row))
    // Upcast events to current schema versions
    return eventUpcasterRegistry.upcastAll(events)
  }

  private toRow(event: DomainEvent, storedAt: string): Omit<DomainEventRow, 'id'> {
    // Extract payload (all properties except base DomainEvent properties)
    const { eventId, eventType, aggregateId, aggregateType, version, correlationId, causationId, occurredAt, ...payload } = event

    return {
      event_id: eventId,
      event_type: eventType,
      aggregate_id: aggregateId,
      aggregate_type: aggregateType,
      version: version ?? 0,
      payload: payload as Record<string, unknown>,
      correlation_id: correlationId ?? null,
      causation_id: causationId ?? null,
      occurred_at: occurredAt.toISOString(),
      stored_at: storedAt,
    }
  }

  private fromRow(row: DomainEventRow): DomainEvent {
    return {
      eventId: row.event_id,
      eventType: row.event_type,
      aggregateId: row.aggregate_id,
      aggregateType: row.aggregate_type,
      version: row.version,
      correlationId: row.correlation_id ?? undefined,
      causationId: row.causation_id ?? undefined,
      occurredAt: new Date(row.occurred_at),
      ...row.payload,
    } as DomainEvent
  }
}

// ============================================================================
// Singleton Management & Dependency Injection
// ============================================================================

/**
 * Global event store instance
 */
let eventStoreInstance: IEventStore | null = null

/**
 * Get the current event store instance
 *
 * Creates a default InMemoryEventStore if not set.
 */
export function getEventStore(): IEventStore {
  if (!eventStoreInstance) {
    // Default to in-memory store for development
    eventStoreInstance = new InMemoryEventStore()

    if (process.env.NODE_ENV === 'development') {
      console.warn('[EventStore] Using InMemoryEventStore. Events will not persist across restarts.')
    }
  }

  return eventStoreInstance
}

/**
 * Set the event store instance (for dependency injection)
 *
 * Call this during application bootstrap to configure the store:
 *
 * @example
 * // In production
 * setEventStore(new SupabaseEventStore())
 *
 * @example
 * // In tests
 * const testStore = new InMemoryEventStore()
 * setEventStore(testStore)
 */
export function setEventStore(store: IEventStore): void {
  eventStoreInstance = store
}

/**
 * Reset the event store (primarily for testing)
 */
export function resetEventStore(): void {
  eventStoreInstance = null
}

/**
 * Create the appropriate event store based on environment
 *
 * @example
 * setEventStore(createEventStore())
 */
export function createEventStore(): IEventStore {
  const useSupabase = process.env.USE_SUPABASE_EVENT_STORE === 'true' || process.env.NODE_ENV === 'production'

  if (useSupabase) {
    return new SupabaseEventStore()
  }

  return new InMemoryEventStore()
}

// ============================================================================
// Convenience Export
// ============================================================================

/**
 * Default event store accessor
 *
 * Use this for general event store operations:
 *
 * @example
 * await eventStore.append(events)
 * const history = await eventStore.getByAggregateId(aggregateId)
 */
export const eventStore = {
  append: (events: DomainEvent[]) => getEventStore().append(events),
  getByAggregateId: (aggregateId: string, fromVersion?: number) => getEventStore().getByAggregateId(aggregateId, fromVersion),
  getByEventType: (eventType: string, since?: Date) => getEventStore().getByEventType(eventType, since),
  getAllSince: (since: Date) => getEventStore().getAllSince(since),
}
