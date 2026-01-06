/**
 * Repository Event Dispatcher
 *
 * Bridge between repository's IEventDispatcher interface and the
 * application's EventDispatcher singleton. This allows repositories
 * to dispatch domain events without tight coupling to the event bus.
 *
 * Supports Outbox Pattern when Unit of Work is provided.
 *
 * Usage:
 * ```typescript
 * // Normal usage (immediate dispatch)
 * const repository = new DocumentSupabaseRepository(supabase, repositoryEventDispatcher)
 *
 * // With Unit of Work (outbox pattern)
 * const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(supabase)
 * const repository = new DocumentSupabaseRepository(supabase, eventDispatcher)
 * ```
 */

import type { DomainEvent } from '@/domain/shared/entities'
import type { IEventDispatcher } from '@/infrastructure/persistence/supabase/base-repository'
import { eventDispatcher } from './event-dispatcher'
import { EventOutbox } from './outbox/event-outbox'
import type { IUnitOfWork } from '@/infrastructure/persistence/unit-of-work'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Repository event dispatcher implementation
 *
 * Implements IEventDispatcher interface expected by repositories
 * and delegates to the application's event dispatcher singleton.
 * 
 * When Unit of Work is provided, events are added to outbox instead
 * of being dispatched immediately.
 */
class RepositoryEventDispatcherImpl implements IEventDispatcher {
  private readonly outbox: EventOutbox | null
  private readonly unitOfWork: IUnitOfWork | null

  constructor(unitOfWork: IUnitOfWork | null = null, supabaseClient?: SupabaseClient) {
    this.unitOfWork = unitOfWork
    this.outbox = unitOfWork && supabaseClient ? new EventOutbox(supabaseClient) : null
  }

  /**
   * Dispatch domain events through the event dispatcher
   * Uses outbox if Unit of Work is active, otherwise dispatches immediately
   */
  async dispatch(events: DomainEvent[]): Promise<void> {
    if (events.length === 0) {
      return
    }

    // If Unit of Work is active, add events to outbox
    if (this.unitOfWork?.isActive() && this.outbox) {
      this.unitOfWork.addEvents(events)
      return
    }

    // Otherwise, dispatch immediately
    await eventDispatcher.dispatchEvents(events)
  }
}

/**
 * Singleton instance for dependency injection into repositories
 * Uses immediate dispatch (no outbox)
 */
export const repositoryEventDispatcher: IEventDispatcher = new RepositoryEventDispatcherImpl()

/**
 * Create repository event dispatcher with Unit of Work support
 * Use this when you need transactional event dispatch
 */
export function createRepositoryEventDispatcher(
  unitOfWork: IUnitOfWork | null,
  supabaseClient: SupabaseClient
): IEventDispatcher {
  return new RepositoryEventDispatcherImpl(unitOfWork, supabaseClient)
}
