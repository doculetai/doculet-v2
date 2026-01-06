/**
 * Base Repository
 *
 * Provides common functionality for Supabase repositories:
 * - Client management
 * - Error handling
 * - Event dispatch after successful operations
 */

import type { DomainEvent } from '@/domain/shared/entities/aggregate-root'
import { AggregateRoot } from '@/domain/shared/entities'
import type { UniqueId } from '@/domain/shared/entities/entity'
import { DatabaseError } from '@/domain/shared/errors'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'
import { trackQuery } from '@/infrastructure/monitoring/query-performance-monitor'

/**
 * Event dispatcher interface
 */
export interface IEventDispatcher {
  dispatch(events: DomainEvent[]): Promise<void>
}

/**
 * No-op event dispatcher for development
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
      console.error(`[DomainEvent] ${event.eventType}:`, JSON.stringify(event, null, 2))
    }
  }
}

/**
 * Base repository configuration
 */
export interface RepositoryConfig {
  useAdmin?: boolean
  eventDispatcher?: IEventDispatcher
}

/**
 * Simple base repository without aggregate constraints (for entities)
 */
export abstract class SimpleSupabaseRepository {
  protected client: SupabaseServerClient | SupabaseAdminClient
  protected eventDispatcher: IEventDispatcher

  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher: IEventDispatcher = new NoOpEventDispatcher()
  ) {
    this.client = client
    this.eventDispatcher = eventDispatcher
  }

  /**
   * Handle Supabase errors consistently
   */
  protected handleError(error: unknown, operation: string): never {
    if (error instanceof Error) {
      throw new DatabaseError(`${operation} failed: ${error.message}`, error)
    }
    throw new DatabaseError(`${operation} failed with unknown error`, error)
  }
}

/**
 * Base repository with common Supabase operations
 */
export abstract class BaseSupabaseRepository<TAggregate extends AggregateRoot<UniqueId>> extends SimpleSupabaseRepository {
  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher: IEventDispatcher = new NoOpEventDispatcher()
  ) {
    super(client, eventDispatcher)
  }

  /**
   * Dispatch domain events from an aggregate and clear them
   */
  protected async dispatchEvents(aggregate: TAggregate): Promise<void> {
    const events = [...aggregate.domainEvents]
    if (events.length > 0) {
      await this.eventDispatcher.dispatch(events)
      aggregate.clearDomainEvents()
    }
  }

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
   * Execute a query with error handling and performance monitoring
   */
  protected async executeQuery<T>(
    operation: string,
    query: Promise<{ data: T | null; error: unknown }>,
    tableName?: string
  ): Promise<T | null> {
    const location = `${this.constructor.name}.${operation}`
    const table = tableName || 'unknown'

    return trackQuery(
      operation,
      table,
      'select',
      location,
      async () => {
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
    )
  }

  /**
   * Execute a mutation with error handling and performance monitoring
   */
  protected async executeMutation<T>(
    operation: string,
    mutation: Promise<{ data: T | null; error: unknown }>,
    tableName?: string,
    mutationType: 'insert' | 'update' | 'delete' = 'update'
  ): Promise<T | null> {
    const location = `${this.constructor.name}.${operation}`
    const table = tableName || 'unknown'

    return trackQuery(
      operation,
      table,
      mutationType,
      location,
      async () => {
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
    )
  }
}
