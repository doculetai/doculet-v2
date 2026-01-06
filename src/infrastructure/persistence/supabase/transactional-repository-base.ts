/**
 * Transactional Repository Base
 *
 * Base class for repositories that support Unit of Work pattern.
 * Extends BaseSupabaseRepository with transaction support.
 */

import { AggregateRoot } from '@/domain/shared/entities'
import type { UniqueId } from '@/domain/shared/entities/entity'
import { DatabaseError } from '@/domain/shared/errors'
import type { SupabaseServerClient, SupabaseAdminClient } from './client'
import type { IEventDispatcher } from './base-repository'
import type { IUnitOfWork } from '../unit-of-work'
import { NoOpEventDispatcher } from './base-repository'

/**
 * Base repository with Unit of Work support
 */
export abstract class TransactionalRepositoryBase<TAggregate extends AggregateRoot<UniqueId>> {
  protected client: SupabaseServerClient | SupabaseAdminClient
  protected eventDispatcher: IEventDispatcher
  protected unitOfWork: IUnitOfWork | null = null

  constructor(
    client: SupabaseServerClient | SupabaseAdminClient,
    eventDispatcher: IEventDispatcher = new NoOpEventDispatcher(),
    unitOfWork: IUnitOfWork | null = null
  ) {
    this.client = client
    this.eventDispatcher = eventDispatcher
    this.unitOfWork = unitOfWork
  }

  /**
   * Set the Unit of Work for this repository
   */
  setUnitOfWork(unitOfWork: IUnitOfWork | null): void {
    this.unitOfWork = unitOfWork
  }

  /**
   * Get the client to use (from UoW if active, otherwise repository client)
   */
  protected getClient(): SupabaseServerClient | SupabaseAdminClient {
    if (this.unitOfWork?.isActive()) {
      return this.unitOfWork.getClient()
    }
    return this.client
  }

  /**
   * Dispatch domain events from an aggregate
   * Uses Unit of Work if active, otherwise dispatches immediately
   */
  protected async dispatchEvents(aggregate: TAggregate): Promise<void> {
    const events = [...aggregate.domainEvents]
    if (events.length === 0) {
      return
    }

    // If in a transaction, events will be added to outbox on commit
    // Otherwise, dispatch immediately
    if (!this.unitOfWork?.isActive()) {
      await this.eventDispatcher.dispatch(events)
      aggregate.clearDomainEvents()
    } else {
      // Events will be cleared after commit
      this.unitOfWork.addEvents(events)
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
}

