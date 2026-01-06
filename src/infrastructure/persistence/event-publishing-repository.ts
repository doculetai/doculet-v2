/**
 * Event Publishing Repository Decorator
 *
 * Wraps any repository to automatically publish domain events after successful persistence.
 *
 * Key Features:
 * - Decorator pattern for non-invasive event publishing
 * - Events are published ONLY after successful save/update
 * - Failed persistence = no events published
 * - Supports both immediate dispatch and Unit of Work integration
 * - Clears events from aggregate after publishing
 *
 * Usage:
 * ```typescript
 * // Without Unit of Work (immediate dispatch)
 * const userRepo = new UserSupabaseRepository(client)
 * const eventPublishingRepo = new EventPublishingRepository(userRepo, eventDispatcher)
 *
 * // With Unit of Work (outbox pattern)
 * const uow = createUnitOfWork(client)
 * const eventPublishingRepo = new EventPublishingRepository(userRepo, eventDispatcher, uow)
 * ```
 */

import { Result, type DomainError } from '@/domain/shared/types'
import type { AggregateRoot } from '@/domain/shared/entities'
import type { UniqueId } from '@/domain/shared/entities/entity'
import type { IEventDispatcher } from './supabase/base-repository'
import type { IUnitOfWork } from './unit-of-work'

// ============================================================================
// Types
// ============================================================================

/**
 * Generic repository interface for aggregates
 */
export interface IAggregateRepository<
  TAggregate extends AggregateRoot<TId>,
  TId extends UniqueId,
  TError extends DomainError = DomainError
> {
  findById(id: TId): Promise<Result<TAggregate, TError>>
  save(aggregate: TAggregate): Promise<Result<void, TError>>
  update?(aggregate: TAggregate): Promise<Result<void, TError>>
  delete?(id: TId): Promise<Result<void, TError>>
}

/**
 * Options for event publishing behavior
 */
export interface EventPublishingOptions {
  /**
   * Publish events immediately after persistence (default: true when no UoW)
   */
  immediatePublish?: boolean

  /**
   * Log event publishing operations
   */
  debug?: boolean

  /**
   * Continue with save even if event publishing fails
   */
  ignorePublishErrors?: boolean
}

// ============================================================================
// Event Publishing Repository Decorator
// ============================================================================

/**
 * Repository decorator that adds automatic domain event publishing
 *
 * Wraps any repository implementation and:
 * 1. Intercepts save/update operations
 * 2. Extracts domain events from the aggregate after successful persistence
 * 3. Publishes events via the event dispatcher
 * 4. Clears events from the aggregate
 *
 * When Unit of Work is provided:
 * - Registers aggregate with UoW for event collection
 * - Events are published by UoW on commit
 */
export class EventPublishingRepository<
  TAggregate extends AggregateRoot<TId>,
  TId extends UniqueId,
  TError extends DomainError = DomainError
> implements IAggregateRepository<TAggregate, TId, TError>
{
  private readonly repository: IAggregateRepository<TAggregate, TId, TError>
  private readonly eventDispatcher: IEventDispatcher
  private readonly unitOfWork: IUnitOfWork | null
  private readonly options: Required<EventPublishingOptions>

  constructor(
    repository: IAggregateRepository<TAggregate, TId, TError>,
    eventDispatcher: IEventDispatcher,
    unitOfWork: IUnitOfWork | null = null,
    options: EventPublishingOptions = {}
  ) {
    this.repository = repository
    this.eventDispatcher = eventDispatcher
    this.unitOfWork = unitOfWork
    this.options = {
      immediatePublish: options.immediatePublish ?? (unitOfWork === null),
      debug: options.debug ?? process.env.NODE_ENV === 'development',
      ignorePublishErrors: options.ignorePublishErrors ?? false,
    }
  }

  /**
   * Find aggregate by ID (pass-through)
   */
  async findById(id: TId): Promise<Result<TAggregate, TError>> {
    return this.repository.findById(id)
  }

  /**
   * Save aggregate and publish domain events after success
   */
  async save(aggregate: TAggregate): Promise<Result<void, TError>> {
    // If UoW is active, register aggregate for event collection
    if (this.unitOfWork?.isActive()) {
      this.unitOfWork.registerAggregate(aggregate)
    }

    // Perform the actual save
    const result = await this.repository.save(aggregate)

    // Only publish events if save succeeded
    if (Result.isOk(result)) {
      await this.publishEventsForAggregate(aggregate)
    }

    return result
  }

  /**
   * Update aggregate and publish domain events after success
   */
  async update(aggregate: TAggregate): Promise<Result<void, TError>> {
    if (!this.repository.update) {
      // Fallback to save if update is not implemented
      return this.save(aggregate)
    }

    // If UoW is active, register aggregate for event collection
    if (this.unitOfWork?.isActive()) {
      this.unitOfWork.registerAggregate(aggregate)
    }

    // Perform the actual update
    const result = await this.repository.update(aggregate)

    // Only publish events if update succeeded
    if (Result.isOk(result)) {
      await this.publishEventsForAggregate(aggregate)
    }

    return result
  }

  /**
   * Delete aggregate by ID (pass-through)
   */
  async delete(id: TId): Promise<Result<void, TError>> {
    if (!this.repository.delete) {
      throw new Error('Delete operation not supported by underlying repository')
    }
    return this.repository.delete(id)
  }

  // ============================================================================
  // Private Helpers
  // ============================================================================

  /**
   * Publish domain events from an aggregate
   */
  private async publishEventsForAggregate(aggregate: TAggregate): Promise<void> {
    // If UoW is active, events will be published on commit
    // Don't publish immediately
    if (this.unitOfWork?.isActive()) {
      if (this.options.debug) {
        console.warn(
          `[EventPublishingRepository] Deferred ${aggregate.domainEvents.length} events to Unit of Work`
        )
      }
      return
    }

    // Get events before clearing
    const events = [...aggregate.domainEvents]

    if (events.length === 0) {
      return
    }

    if (this.options.debug) {
      console.warn(
        `[EventPublishingRepository] Publishing ${events.length} events for aggregate ${aggregate.id}`
      )
    }

    try {
      // Publish events via dispatcher
      await this.eventDispatcher.dispatch(events)

      // Clear events from aggregate AFTER successful publishing
      aggregate.clearDomainEvents()

      if (this.options.debug) {
        console.warn(`[EventPublishingRepository] Successfully published ${events.length} events`)
      }
    } catch (error) {
      console.error('[EventPublishingRepository] Failed to publish events:', error)

      if (!this.options.ignorePublishErrors) {
        throw error
      }
    }
  }
}

// ============================================================================
// Factory Functions
// ============================================================================

/**
 * Create an event publishing repository decorator
 */
export function withEventPublishing<
  TAggregate extends AggregateRoot<TId>,
  TId extends UniqueId,
  TError extends DomainError = DomainError
>(
  repository: IAggregateRepository<TAggregate, TId, TError>,
  eventDispatcher: IEventDispatcher,
  options?: EventPublishingOptions & { unitOfWork?: IUnitOfWork }
): EventPublishingRepository<TAggregate, TId, TError> {
  return new EventPublishingRepository(
    repository,
    eventDispatcher,
    options?.unitOfWork ?? null,
    options
  )
}

/**
 * Higher-order function to wrap repository class with event publishing
 */
export function createEventPublishingRepositoryFactory<
  TAggregate extends AggregateRoot<TId>,
  TId extends UniqueId,
  TError extends DomainError = DomainError
>(
  eventDispatcher: IEventDispatcher,
  defaultOptions?: EventPublishingOptions
): (
  repository: IAggregateRepository<TAggregate, TId, TError>,
  unitOfWork?: IUnitOfWork
) => EventPublishingRepository<TAggregate, TId, TError> {
  return (repository, unitOfWork) =>
    new EventPublishingRepository(repository, eventDispatcher, unitOfWork ?? null, defaultOptions)
}

// ============================================================================
// Event Collecting Repository Mixin
// ============================================================================

/**
 * Mixin to add event publishing capabilities to any repository class
 *
 * Usage:
 * ```typescript
 * class MyRepository extends EventCollectingMixin(BaseRepository) {
 *   async save(aggregate: MyAggregate) {
 *     const result = await super.save(aggregate)
 *     if (Result.isOk(result)) {
 *       await this.publishAndClearEvents(aggregate)
 *     }
 *     return result
 *   }
 * }
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function EventCollectingMixin<TBase extends new (...args: any[]) => object>(
  Base: TBase
) {
  return class EventCollectingClass extends Base {
    protected eventDispatcher: IEventDispatcher | null = null
    protected unitOfWork: IUnitOfWork | null = null

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    constructor(...args: any[]) {
      super(...args)
    }

    setEventDispatcher(dispatcher: IEventDispatcher): void {
      this.eventDispatcher = dispatcher
    }

    setUnitOfWork(uow: IUnitOfWork): void {
      this.unitOfWork = uow
    }

    protected async publishAndClearEvents<TId extends UniqueId>(
      aggregate: AggregateRoot<TId>
    ): Promise<void> {
      // If UoW is active, register aggregate instead of publishing
      if (this.unitOfWork?.isActive()) {
        this.unitOfWork.registerAggregate(aggregate)
        return
      }

      // Otherwise, publish immediately
      if (this.eventDispatcher) {
        const events = [...aggregate.domainEvents]
        if (events.length > 0) {
          await this.eventDispatcher.dispatch(events)
          aggregate.clearDomainEvents()
        }
      }
    }
  }
}
