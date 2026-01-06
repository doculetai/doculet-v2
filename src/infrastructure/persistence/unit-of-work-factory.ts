/**
 * Unit of Work Factory
 *
 * Creates Unit of Work instances with proper event dispatcher integration.
 *
 * Provides convenience methods for creating transactional contexts with
 * automatic event publishing.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { createUnitOfWork, type IUnitOfWork, type UnitOfWorkOptions } from './unit-of-work'
import { createRepositoryEventDispatcher } from '@/infrastructure/events/repository-event-dispatcher'
import type { IEventDispatcher } from './supabase/base-repository'

/**
 * Result of creating a Unit of Work with dispatcher
 */
export interface UnitOfWorkWithDispatcher {
  unitOfWork: IUnitOfWork
  eventDispatcher: IEventDispatcher
}

/**
 * Create a Unit of Work with integrated event dispatcher
 *
 * This factory creates a UoW and configures the repository event dispatcher
 * to use the outbox pattern when the UoW is active.
 *
 * Usage:
 * ```typescript
 * const { unitOfWork, eventDispatcher } = createUnitOfWorkWithDispatcher(client)
 * const repository = new UserRepository(client, eventDispatcher)
 *
 * await unitOfWork.begin()
 * await repository.save(user) // Events collected, not dispatched
 * await unitOfWork.commit()   // Events published after commit
 * ```
 */
export function createUnitOfWorkWithDispatcher(
  client: SupabaseClient,
  options?: UnitOfWorkOptions
): UnitOfWorkWithDispatcher {
  const unitOfWork = createUnitOfWork(client, options)
  const eventDispatcher = createRepositoryEventDispatcher(unitOfWork, client)

  return {
    unitOfWork,
    eventDispatcher,
  }
}

/**
 * Execute a function within a transactional context with event publishing
 *
 * Provides a convenient way to run operations within a Unit of Work,
 * automatically handling begin/commit/rollback.
 *
 * Usage:
 * ```typescript
 * const result = await executeWithUnitOfWork(
 *   client,
 *   async ({ unitOfWork, eventDispatcher }) => {
 *     const repository = new UserRepository(client, eventDispatcher)
 *     await repository.save(user)
 *     return user.id
 *   }
 * )
 * ```
 */
export async function executeWithUnitOfWork<T>(
  client: SupabaseClient,
  fn: (context: UnitOfWorkWithDispatcher) => Promise<T>,
  options?: UnitOfWorkOptions
): Promise<T> {
  const context = createUnitOfWorkWithDispatcher(client, options)

  const beginResult = await context.unitOfWork.begin()
  if (beginResult._tag === 'Err') {
    throw beginResult.error
  }

  try {
    const result = await fn(context)

    const commitResult = await context.unitOfWork.commit()
    if (commitResult._tag === 'Err') {
      throw commitResult.error
    }

    return result
  } catch (error) {
    await context.unitOfWork.rollback()
    throw error
  }
}


