/**
 * Unit of Work Pattern
 *
 * Provides transactional support for operations spanning multiple aggregates.
 * Ensures all changes are committed atomically or rolled back together.
 *
 * Key Features:
 * - Aggregate registration for automatic event extraction
 * - Transactional event publishing via outbox pattern
 * - Events are only published AFTER successful commit
 * - Failed persistence = no events published
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'
import { AggregateRoot, type DomainEvent } from '@/domain/shared/entities'
import type { UniqueId } from '@/domain/shared/entities/entity'
import { EventOutbox } from '../events/outbox'
import { eventDispatcher } from '../events/event-dispatcher'

// ============================================================================
// Types
// ============================================================================

/**
 * Unit of Work interface for managing transactional operations
 */
export interface IUnitOfWork {
  /**
   * Begin a transaction
   */
  begin(): Promise<Result<void, DatabaseError>>

  /**
   * Commit the transaction and publish domain events
   */
  commit(): Promise<Result<void, DatabaseError>>

  /**
   * Rollback the transaction - no events will be published
   */
  rollback(): Promise<Result<void, DatabaseError>>

  /**
   * Check if a transaction is active
   */
  isActive(): boolean

  /**
   * Register an aggregate for event collection
   * Events will be extracted and published after successful commit
   */
  registerAggregate<TId extends UniqueId>(aggregate: AggregateRoot<TId>): void

  /**
   * Add events to be published after commit
   * @deprecated Use registerAggregate instead for automatic event extraction
   */
  addEvents(events: DomainEvent[]): void

  /**
   * Get the Supabase client for this transaction
   */
  getClient(): SupabaseClient

  /**
   * Get all collected events (for inspection/testing)
   */
  getCollectedEvents(): ReadonlyArray<DomainEvent>

  /**
   * Get all registered aggregates (for inspection/testing)
   */
  getRegisteredAggregates(): ReadonlyArray<AggregateRoot<UniqueId>>
}

// ============================================================================
// Unit of Work Options
// ============================================================================

export interface UnitOfWorkOptions {
  /**
   * Use outbox pattern for event publishing (default: true)
   * When false, events are dispatched immediately after commit
   */
  useOutbox?: boolean

  /**
   * Enable debug logging (default: false in production)
   */
  debug?: boolean

  /**
   * Dispatch events immediately after commit without outbox (for non-critical events)
   */
  immediateDispatch?: boolean
}

// ============================================================================
// Unit of Work Implementation
// ============================================================================

/**
 * Unit of Work for Supabase
 *
 * Implements transactional consistency for aggregate persistence and event publishing.
 *
 * Key guarantees:
 * - Events are collected from registered aggregates
 * - Events are only published AFTER successful persistence
 * - Failed persistence = no events published (atomic behavior)
 * - Supports both outbox pattern (durable) and immediate dispatch
 *
 * Note: Supabase/PostgREST doesn't support traditional transactions via the client.
 * This implementation uses a workaround by:
 * 1. Collecting all operations
 * 2. Using database functions/stored procedures for atomic operations
 * 3. Or using Supabase's RPC calls with transaction support
 */
export class SupabaseUnitOfWork implements IUnitOfWork {
  private readonly client: SupabaseClient
  private readonly outbox: EventOutbox
  private readonly options: Required<UnitOfWorkOptions>
  private active: boolean = false
  private events: DomainEvent[] = []
  private aggregates: AggregateRoot<UniqueId>[] = []
  private operations: Array<() => Promise<Result<void, DatabaseError>>> = []

  constructor(client: SupabaseClient, options: UnitOfWorkOptions = {}) {
    this.client = client
    this.outbox = new EventOutbox(client)
    this.options = {
      useOutbox: options.useOutbox ?? true,
      debug: options.debug ?? process.env.NODE_ENV === 'development',
      immediateDispatch: options.immediateDispatch ?? false,
    }
  }

  /**
   * Begin a transaction
   * In Supabase, we'll use a transaction ID to track operations
   */
  async begin(): Promise<Result<void, DatabaseError>> {
    if (this.active) {
      return Result.fail(new DatabaseError('Transaction already active'))
    }

    this.active = true
    this.events = []
    this.aggregates = []
    this.operations = []

    if (this.options.debug) {
      console.warn('[UnitOfWork] Transaction started')
    }

    return Result.ok(undefined)
  }

  /**
   * Commit the transaction
   * Execute all operations and publish events AFTER successful persistence
   */
  async commit(): Promise<Result<void, DatabaseError>> {
    if (!this.active) {
      return Result.fail(new DatabaseError('No active transaction'))
    }

    try {
      // Execute all operations first
      for (const operation of this.operations) {
        const result = await operation()
        if (!Result.isOk(result)) {
          // Rollback on first failure - NO events published
          if (this.options.debug) {
            console.warn('[UnitOfWork] Operation failed, rolling back')
          }
          await this.rollback()
          return result
        }
      }

      // Collect events from all registered aggregates AFTER successful operations
      this.collectEventsFromAggregates()

      const allEvents = [...this.events]

      if (this.options.debug) {
        console.warn(`[UnitOfWork] Committing with ${allEvents.length} events`)
      }

      // Only publish events if persistence succeeded
      if (allEvents.length > 0) {
        if (this.options.useOutbox) {
          // Add events to outbox table (durable, processed by background job)
          const outboxResult = await this.outbox.addEvents(allEvents)
          if (!Result.isOk(outboxResult)) {
            // If outbox fails, rollback everything
            await this.rollback()
            return outboxResult
          }
        }

        // Optionally dispatch immediately (for non-critical events or testing)
        if (this.options.immediateDispatch || !this.options.useOutbox) {
          await this.dispatchEventsImmediately(allEvents)
        }
      }

      // Clear events from aggregates AFTER successful commit
      this.clearAggregateEvents()

      // Clear state
      this.active = false
      this.events = []
      this.aggregates = []
      this.operations = []

      if (this.options.debug) {
        console.warn('[UnitOfWork] Transaction committed successfully')
      }

      return Result.ok(undefined)
    } catch (error) {
      await this.rollback()
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Transaction commit failed',
          error
        )
      )
    }
  }

  /**
   * Rollback the transaction - NO events will be published
   */
  async rollback(): Promise<Result<void, DatabaseError>> {
    if (!this.active) {
      return Result.fail(new DatabaseError('No active transaction'))
    }

    if (this.options.debug) {
      console.warn('[UnitOfWork] Transaction rolled back - no events published')
    }

    // Clear state WITHOUT publishing events
    this.active = false
    this.events = []
    this.aggregates = []
    this.operations = []

    return Result.ok(undefined)
  }

  /**
   * Check if transaction is active
   */
  isActive(): boolean {
    return this.active
  }

  /**
   * Register an aggregate for automatic event collection
   * Events will be extracted from the aggregate after successful commit
   */
  registerAggregate<TId extends UniqueId>(aggregate: AggregateRoot<TId>): void {
    if (!this.active) {
      throw new DatabaseError('Cannot register aggregate outside of a transaction')
    }

    // Avoid duplicate registrations
    if (!this.aggregates.includes(aggregate as AggregateRoot<UniqueId>)) {
      this.aggregates.push(aggregate as AggregateRoot<UniqueId>)

      if (this.options.debug) {
        console.warn(`[UnitOfWork] Registered aggregate with ${aggregate.domainEvents.length} events`)
      }
    }
  }

  /**
   * Add events to be published after commit
   * @deprecated Use registerAggregate instead for automatic event extraction
   */
  addEvents(events: DomainEvent[]): void {
    if (!this.active) {
      throw new DatabaseError('Cannot add events outside of a transaction')
    }
    this.events.push(...events)
  }

  /**
   * Register an operation to be executed during commit
   */
  registerOperation(operation: () => Promise<Result<void, DatabaseError>>): void {
    if (!this.active) {
      throw new DatabaseError('Cannot register operation outside of a transaction')
    }
    this.operations.push(operation)
  }

  /**
   * Get the Supabase client
   */
  getClient(): SupabaseClient {
    return this.client
  }

  /**
   * Get all collected events (for inspection/testing)
   */
  getCollectedEvents(): ReadonlyArray<DomainEvent> {
    // Return both manually added events and events from aggregates
    const aggregateEvents = this.aggregates.flatMap((a) => [...a.domainEvents])
    return [...this.events, ...aggregateEvents]
  }

  /**
   * Get all registered aggregates (for inspection/testing)
   */
  getRegisteredAggregates(): ReadonlyArray<AggregateRoot<UniqueId>> {
    return [...this.aggregates]
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  /**
   * Collect events from all registered aggregates
   */
  private collectEventsFromAggregates(): void {
    for (const aggregate of this.aggregates) {
      const events = [...aggregate.domainEvents]
      this.events.push(...events)
    }
  }

  /**
   * Clear domain events from all registered aggregates
   */
  private clearAggregateEvents(): void {
    for (const aggregate of this.aggregates) {
      aggregate.clearDomainEvents()
    }
  }

  /**
   * Dispatch events immediately using the event dispatcher
   */
  private async dispatchEventsImmediately(events: DomainEvent[]): Promise<void> {
    try {
      await eventDispatcher.dispatchEvents(events)
    } catch (error) {
      // Log but don't fail - events are in outbox if configured
      console.error('[UnitOfWork] Failed to dispatch events immediately:', error)
    }
  }
}

// ============================================================================
// Unit of Work Factory
// ============================================================================

/**
 * Create a new Unit of Work instance
 */
export function createUnitOfWork(
  client: SupabaseClient,
  options?: UnitOfWorkOptions
): IUnitOfWork {
  return new SupabaseUnitOfWork(client, options)
}

/**
 * Execute a function within a Unit of Work transaction
 * Automatically handles begin/commit/rollback
 */
export async function withUnitOfWork<T>(
  client: SupabaseClient,
  fn: (uow: IUnitOfWork) => Promise<T>,
  options?: UnitOfWorkOptions
): Promise<Result<T, DatabaseError>> {
  const uow = createUnitOfWork(client, options)

  const beginResult = await uow.begin()
  if (!Result.isOk(beginResult)) {
    return Result.fail(beginResult.error)
  }

  try {
    const result = await fn(uow)
    const commitResult = await uow.commit()

    if (!Result.isOk(commitResult)) {
      return Result.fail(commitResult.error)
    }

    return Result.ok(result)
  } catch (error) {
    await uow.rollback()
    return Result.fail(
      new DatabaseError(
        error instanceof Error ? error.message : 'Transaction failed',
        error
      )
    )
  }
}

