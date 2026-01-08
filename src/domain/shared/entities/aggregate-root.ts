/**
 * Aggregate Root Base Class
 *
 * Aggregates are clusters of domain objects treated as a single unit.
 * The Aggregate Root is the entry point and ensures consistency boundaries.
 *
 * Key responsibilities:
 * - Enforce invariants within the aggregate boundary
 * - Collect domain events for later publishing
 * - Provide the only external access point to the aggregate
 */

import { Entity, type UniqueId, EntityId } from './entity'

/**
 * Domain Event interface
 *
 * Events are the source of truth for aggregate state changes.
 * The schemaVersion field enables event evolution and upcasting.
 */
export interface DomainEvent {
  readonly eventId: string
  readonly eventType: string
  readonly occurredAt: Date
  readonly aggregateId: string
  readonly aggregateType: string
  readonly correlationId?: string
  readonly causationId?: string
  /** Aggregate version at time of event */
  readonly version?: number
  /** Schema version for event evolution (defaults to 1) */
  readonly schemaVersion?: number
}

/**
 * Base domain event implementation
 */
// #region agent log
if (typeof globalThis !== 'undefined') {
  const logData = {
    location: 'aggregate-root.ts:38',
    message: 'BaseDomainEvent class definition starting',
    data: {
      timestamp: Date.now(),
      moduleLoaded: true,
    },
    timestamp: Date.now(),
    sessionId: 'debug-session',
    runId: 'build-investigation-2',
    hypothesisId: 'D',
  };
  try {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {});
  } catch (e) {}
  console.log('[DEBUG] aggregate-root.ts:38 - BaseDomainEvent class definition starting');
}
// #endregion

// Export BaseDomainEvent as a concrete class to work around webpack bundling issues
// Subclasses should override eventType with a const assertion
export class BaseDomainEvent implements DomainEvent {
  readonly eventId: string
  readonly occurredAt: Date
  readonly aggregateId: string
  readonly aggregateType: string
  readonly correlationId?: string
  readonly causationId?: string
  readonly version?: number
  readonly schemaVersion: number

  // Default value - subclasses should override with const assertion
  readonly eventType: string = 'base.event'

  /**
   * Override in subclasses to specify the current schema version
   * Increment when the event payload structure changes
   */
  protected static readonly SCHEMA_VERSION = 1

  constructor(props: {
    aggregateId: string
    aggregateType: string
    correlationId?: string
    causationId?: string
    version?: number
    schemaVersion?: number
  }) {
    this.eventId = crypto.randomUUID()
    this.occurredAt = new Date()
    this.aggregateId = props.aggregateId
    this.aggregateType = props.aggregateType
    this.correlationId = props.correlationId
    this.causationId = props.causationId
    this.version = props.version
    // Use provided schemaVersion or default to the class constant
    this.schemaVersion = props.schemaVersion ?? (this.constructor as typeof BaseDomainEvent).SCHEMA_VERSION
  }

  toJSON(): Record<string, unknown> {
    return {
      eventId: this.eventId,
      eventType: this.eventType,
      occurredAt: this.occurredAt.toISOString(),
      aggregateId: this.aggregateId,
      aggregateType: this.aggregateType,
      correlationId: this.correlationId,
      causationId: this.causationId,
      version: this.version,
      schemaVersion: this.schemaVersion,
    }
  }
}

// Explicitly export BaseDomainEvent to help webpack resolve it correctly
// This ensures the class is available when webpack's _inherits helper runs
export { BaseDomainEvent }

/**
 * Aggregate Root base class
 *
 * Extends Entity with domain event support
 */
export abstract class AggregateRoot<TId extends UniqueId = EntityId> extends Entity<TId> {
  private _domainEvents: DomainEvent[] = []
  private _version: number = 0

  protected constructor(id: TId, version: number = 0) {
    super(id)
    this._version = version
  }

  /**
   * Get the aggregate type name (for events)
   */
  protected abstract get aggregateType(): string

  /**
   * Get current version (for optimistic concurrency)
   */
  get version(): number {
    return this._version
  }

  /**
   * Get all uncommitted domain events
   */
  get domainEvents(): ReadonlyArray<DomainEvent> {
    return [...this._domainEvents]
  }

  /**
   * Add a domain event to be published
   */
  protected addDomainEvent(event: DomainEvent): void {
    this._domainEvents.push(event)
  }

  /**
   * Clear domain events after publishing
   */
  clearDomainEvents(): void {
    this._domainEvents = []
  }

  /**
   * Increment version (call after successful persistence)
   */
  incrementVersion(): void {
    this._version++
  }

  /**
   * Create a domain event with aggregate context
   */
  protected createEvent<T extends Record<string, unknown>>(
    EventClass: new (props: {
      aggregateId: string
      aggregateType: string
      version: number
    } & T) => DomainEvent,
    props: T
  ): DomainEvent {
    return new EventClass({
      ...props,
      aggregateId: this._id.value,
      aggregateType: this.aggregateType,
      version: this._version,
    })
  }
}

/**
 * Audit information for entities
 */
export interface AuditInfo {
  readonly createdAt: Date
  readonly createdBy?: string
  readonly updatedAt: Date
  readonly updatedBy?: string
}

/**
 * Create fresh audit info
 */
export function createAuditInfo(userId?: string): AuditInfo {
  const now = new Date()
  return {
    createdAt: now,
    createdBy: userId,
    updatedAt: now,
    updatedBy: userId,
  }
}

/**
 * Update audit info
 */
export function updateAuditInfo(existing: AuditInfo, userId?: string): AuditInfo {
  return {
    ...existing,
    updatedAt: new Date(),
    updatedBy: userId,
  }
}
