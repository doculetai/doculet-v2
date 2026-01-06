/**
 * Event Publishing Base Repository
 *
 * Enhanced base repository that provides automatic domain event publishing
 * integrated with the Unit of Work pattern and event outbox.
 *
 * Key Features:
 * - Automatic event extraction from aggregates after save/update
 * - Integration with Unit of Work for transactional consistency
 * - Events are published ONLY after successful persistence
 * - Supports both immediate dispatch and outbox pattern
 * - Clears events from aggregate after successful publishing
 *
 * Usage:
 * ```typescript
 * class UserRepository extends EventPublishingBaseRepository<User> {
 *   async save(user: User): Promise<Result<void, Error>> {
 *     const result = await this.client.from('users').insert(...)
 *     if (!result.error) {
 *       await this.publishEventsAndClear(user)
 *     }
 *     return ...
 *   }
 * }
 * ```
 */

import type { DomainEvent } from '@/domain/shared/entities/aggregate-root'
import { AggregateRoot } from '@/domain/shared/entities'
import type { UniqueId } from '@/domain/shared/entities/entity'
import { DatabaseError } from '@/domain/shared/errors'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'
import type { IUnitOfWork } from '../unit-of-work'

// ============================================================================
// Event Dispatcher Interface
// ============================================================================

/**
 * Event dispatcher interface for publishing domain events
 */
export interface IEventDispatcher {
  dispatch(events: DomainEvent[]): Promise<void>
}

/**
 * No-op event dispatcher (events are silently ignored)
 */
export class NoOpEventDispatcher implements IEventDispatcher {
  async dispatch(_events: DomainEvent[]): Promise<void> {
    // No-op - events are silently ignored
  }
}

/**
 * Logging event dispatcher for debugging
 */
export class LoggingEventDispatcher implements IEventDispatcher {
  async dispatch(events: DomainEvent[]): Promise<void> {
    for (const event of events) {
      console.warn(`[DomainEvent] ${event.eventType}:`, JSON.stringify(event, null, 2))
    }
  }
}

// ============================================================================
// Repository Configuration
// ============================================================================

/**
 * Configuration options for event publishing repositories
 */
export interface EventPublishingRepositoryConfig {
  /**
   * Event dispatcher for publishing domain events
   */
  eventDispatcher?: IEventDispatcher

  /**
   * Unit of Work for transactional consistency
   * When provided, events are collected and published on commit
   */
  unitOfWork?: IUnitOfWork

  /**
   * Enable debug logging
   */
  debug?: boolean

  /**
   * Publish events immediately even when UoW is active (not recommended)
   */
  forceImmediatePublish?: boolean
}

// ============================================================================
// Event Publishing Base Repository
// ============================================================================

/**
 * Base repository with integrated domain event publishing
 *
 * Provides:
 * - Automatic event publishing after successful persistence
 * - Unit of Work integration for transactional consistency
 * - Event extraction and clearing from aggregates
 * - Error handling for database operations
 */
export abstract class EventPublishingBaseRepository<
  TAggregate extends AggregateRoot<TId>,
  TId extends UniqueId = UniqueId
> {
  protected readonly client: SupabaseServerClient | SupabaseAdminClient
  protected readonly eventDispatcher: IEventDispatcher
  protected readonly unitOfWork: IUnitOfWork | null
  protected readonly debug: boolean
  protected readonly forceImmediatePublish: boolean

  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    config: EventPublishingRepositoryConfig = {}
  ) {
    this.client = client
    this.eventDispatcher = config.eventDispatcher ?? new NoOpEventDispatcher()
    this.unitOfWork = config.unitOfWork ?? null
    this.debug = config.debug ?? process.env.NODE_ENV === 'development'
    this.forceImmediatePublish = config.forceImmediatePublish ?? false
  }

  // ============================================================================
  // Event Publishing Methods
  // ============================================================================

  /**
   * Publish domain events from an aggregate and clear them
   *
   * Call this AFTER successful persistence to ensure events are only
   * published when the aggregate is actually saved.
   *
   * When Unit of Work is active:
   * - Registers aggregate with UoW
   * - Events will be published on UoW commit
   *
   * When no Unit of Work:
   * - Events are dispatched immediately
   * - Events are cleared from aggregate after publishing
   */
  protected async publishEventsAndClear(aggregate: TAggregate): Promise<void> {
    const events = [...aggregate.domainEvents]

    if (events.length === 0) {
      return
    }

    if (this.debug) {
      console.warn(
        `[EventPublishingRepository] Processing ${events.length} events for ${aggregate.constructor.name}`
      )
    }

    // If Unit of Work is active and we're not forcing immediate publish
    if (this.unitOfWork?.isActive() && !this.forceImmediatePublish) {
      // Register aggregate with UoW for event collection on commit
      this.unitOfWork.registerAggregate(aggregate)

      if (this.debug) {
        console.warn(
          `[EventPublishingRepository] Deferred ${events.length} events to Unit of Work`
        )
      }
      return
    }

    // Otherwise, publish immediately
    await this.dispatchEventsImmediately(aggregate)
  }

  /**
   * Dispatch events immediately without Unit of Work
   * Events are cleared from aggregate after successful dispatch
   */
  protected async dispatchEventsImmediately(aggregate: TAggregate): Promise<void> {
    const events = [...aggregate.domainEvents]

    if (events.length === 0) {
      return
    }

    try {
      await this.eventDispatcher.dispatch(events)

      // Clear events ONLY after successful dispatch
      aggregate.clearDomainEvents()

      if (this.debug) {
        console.warn(
          `[EventPublishingRepository] Successfully dispatched ${events.length} events`
        )
      }
    } catch (error) {
      console.error('[EventPublishingRepository] Failed to dispatch events:', error)
      throw error
    }
  }

  /**
   * Register aggregate with Unit of Work without dispatching
   * Use this when you want to defer event publishing to UoW commit
   */
  protected registerWithUnitOfWork(aggregate: TAggregate): boolean {
    if (this.unitOfWork?.isActive()) {
      this.unitOfWork.registerAggregate(aggregate)
      return true
    }
    return false
  }

  // ============================================================================
  // Error Handling
  // ============================================================================

  /**
   * Handle Supabase errors consistently
   */
  protected handleError(error: unknown, operation: string): never {
    if (error instanceof Error) {
      throw new DatabaseError(`${operation} failed: ${error.message}`, error)
    }
    throw new DatabaseError(`${operation} failed with unknown error`, error)
  }

  /**
   * Execute a query with error handling
   */
  protected async executeQuery<T>(
    operation: string,
    query: Promise<{ data: T | null; error: unknown }>
  ): Promise<T | null> {
    try {
      const { data, error } = await query
      if (error) {
        this.handleError(error, operation)
      }
      return data
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error
      }
      this.handleError(error, operation)
    }
  }

  /**
   * Execute a mutation with error handling
   */
  protected async executeMutation<T>(
    operation: string,
    mutation: Promise<{ data: T | null; error: unknown }>
  ): Promise<T | null> {
    try {
      const { data, error } = await mutation
      if (error) {
        this.handleError(error, operation)
      }
      return data
    } catch (error) {
      if (error instanceof DatabaseError) {
        throw error
      }
      this.handleError(error, operation)
    }
  }

  /**
   * Execute a mutation and publish events on success
   * This is a convenience method that combines mutation + event publishing
   */
  protected async executeMutationWithEvents<T>(
    operation: string,
    mutation: Promise<{ data: T | null; error: unknown }>,
    aggregate: TAggregate
  ): Promise<T | null> {
    const result = await this.executeMutation(operation, mutation)

    // Publish events only after successful mutation
    await this.publishEventsAndClear(aggregate)

    return result
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create an event publishing repository configuration
 */
export function createEventPublishingConfig(
  eventDispatcher: IEventDispatcher,
  unitOfWork?: IUnitOfWork,
  options?: { debug?: boolean; forceImmediatePublish?: boolean }
): EventPublishingRepositoryConfig {
  return {
    eventDispatcher,
    unitOfWork,
    debug: options?.debug,
    forceImmediatePublish: options?.forceImmediatePublish,
  }
}
