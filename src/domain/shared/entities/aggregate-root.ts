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
 */
export interface DomainEvent {
  readonly eventId: string
  readonly eventType: string
  readonly occurredAt: Date
  readonly aggregateId: string
  readonly aggregateType: string
  readonly correlationId?: string
  readonly causationId?: string
  readonly version?: number
}

/**
 * Base domain event implementation
 */
export abstract class BaseDomainEvent implements DomainEvent {
  readonly eventId: string
  readonly occurredAt: Date
  readonly aggregateId: string
  readonly aggregateType: string
  readonly correlationId?: string
  readonly causationId?: string
  readonly version?: number

  abstract readonly eventType: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    correlationId?: string
    causationId?: string
    version?: number
  }) {
    this.eventId = crypto.randomUUID()
    this.occurredAt = new Date()
    this.aggregateId = props.aggregateId
    this.aggregateType = props.aggregateType
    this.correlationId = props.correlationId
    this.causationId = props.causationId
    this.version = props.version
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
    }
  }
}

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
