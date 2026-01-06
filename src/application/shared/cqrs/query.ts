/**
 * Query Pattern Interfaces
 *
 * Queries represent requests for data without side effects.
 * They should never modify system state.
 */

import type { Result } from '@/domain/shared/types'
import type { ApplicationError } from '../errors/application-errors'

/**
 * Base query interface
 *
 * @typeParam TResult - The type of data returned by this query
 */
export interface IQuery<TResult> {
  /** Phantom type marker - ensures type parameter is captured */
  readonly _resultType?: TResult
  /**
   * Unique identifier for this query type.
   * Used by the mediator to route to the correct handler.
   */
  readonly queryType: string
}

/**
 * Query handler interface
 *
 * Handlers fetch and return data without modifying state.
 * They should:
 * - Validate query parameters
 * - Fetch data from repositories
 * - Transform to DTOs if needed
 * - Return success or failure
 *
 * @typeParam TQuery - The query type this handler processes
 * @typeParam TResult - The result type on success
 */
export interface IQueryHandler<TQuery extends IQuery<TResult>, TResult> {
  /**
   * Execute the query and return a Result
   */
  execute(query: TQuery): Promise<Result<TResult, ApplicationError>>

  /**
   * The query type this handler processes.
   * Must match the queryType of the queries it handles.
   */
  readonly handlesQuery: string
}

/**
 * Base class for queries with common functionality
 */
export abstract class BaseQuery<TResult> implements IQuery<TResult> {
  abstract readonly queryType: string

  /**
   * Unique correlation ID for tracing this query
   */
  readonly correlationId: string

  /**
   * When this query was created
   */
  readonly timestamp: Date

  constructor(correlationId?: string) {
    this.correlationId = correlationId ?? crypto.randomUUID()
    this.timestamp = new Date()
  }
}

/**
 * Common query options for pagination
 */
export interface PaginationOptions {
  limit?: number
  offset?: number
}

/**
 * Paginated result wrapper
 */
export interface PaginatedResult<T> {
  items: T[]
  total: number
  hasMore: boolean
}
