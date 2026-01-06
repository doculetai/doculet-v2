/**
 * Mediator Pattern Implementation
 *
 * The mediator decouples command/query senders from handlers.
 * Benefits:
 * - Single point for cross-cutting concerns (logging, auth, validation)
 * - Easy to add middleware/pipelines
 * - Handlers can be swapped without changing callers
 */

import { Result } from '@/domain/shared/types'
import { ApplicationError, AppErrorCodes, HandlerNotFoundError } from '../errors/application-errors'
import type { ICommand, ICommandHandler } from './command'
import type { IQuery, IQueryHandler } from './query'

/**
 * Mediator interface for sending commands and queries
 */
export interface IMediator {
  /**
   * Send a command for execution
   */
  send<TResult>(command: ICommand<TResult>): Promise<Result<TResult, ApplicationError>>

  /**
   * Execute a query
   */
  query<TResult>(query: IQuery<TResult>): Promise<Result<TResult, ApplicationError>>
}

/**
 * Handler factory type - creates handler instances on demand
 */
export type CommandHandlerFactory<TCommand extends ICommand<TResult>, TResult = void> = () =>
  | ICommandHandler<TCommand, TResult>
  | Promise<ICommandHandler<TCommand, TResult>>

export type QueryHandlerFactory<TQuery extends IQuery<TResult>, TResult> = () =>
  | IQueryHandler<TQuery, TResult>
  | Promise<IQueryHandler<TQuery, TResult>>

/**
 * Simple registry-based mediator implementation
 *
 * Handlers are registered by command/query type and invoked when matching
 * commands/queries are sent.
 */
export class SimpleMediator implements IMediator {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private commandHandlers = new Map<string, CommandHandlerFactory<any, any>>()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private queryHandlers = new Map<string, QueryHandlerFactory<any, any>>()

  /**
   * Register a command handler factory
   */
  registerCommandHandler<TCommand extends ICommand<TResult>, TResult = void>(
    commandType: string,
    factory: CommandHandlerFactory<TCommand, TResult>
  ): void {
    if (this.commandHandlers.has(commandType)) {
      throw new Error(`Command handler already registered for: ${commandType}`)
    }
    this.commandHandlers.set(commandType, factory)
  }

  /**
   * Register a query handler factory
   */
  registerQueryHandler<TQuery extends IQuery<TResult>, TResult>(
    queryType: string,
    factory: QueryHandlerFactory<TQuery, TResult>
  ): void {
    if (this.queryHandlers.has(queryType)) {
      throw new Error(`Query handler already registered for: ${queryType}`)
    }
    this.queryHandlers.set(queryType, factory)
  }

  /**
   * Send a command for execution
   */
  async send<TResult>(command: ICommand<TResult>): Promise<Result<TResult, ApplicationError>> {
    const factory = this.commandHandlers.get(command.commandType)

    if (!factory) {
      return Result.fail(
        new HandlerNotFoundError(`No handler registered for command: ${command.commandType}`)
      )
    }

    try {
      const handler = await factory()
      return await handler.execute(command)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.COMMAND_EXECUTION_FAILED,
          `Failed to execute command ${command.commandType}: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  /**
   * Execute a query
   */
  async query<TResult>(query: IQuery<TResult>): Promise<Result<TResult, ApplicationError>> {
    const factory = this.queryHandlers.get(query.queryType)

    if (!factory) {
      return Result.fail(
        new HandlerNotFoundError(`No handler registered for query: ${query.queryType}`)
      )
    }

    try {
      const handler = await factory()
      return await handler.execute(query)
    } catch (error) {
      return Result.fail(
        new ApplicationError(
          AppErrorCodes.QUERY_EXECUTION_FAILED,
          `Failed to execute query ${query.queryType}: ${error instanceof Error ? error.message : 'Unknown error'}`
        )
      )
    }
  }

  /**
   * Check if a command handler is registered
   */
  hasCommandHandler(commandType: string): boolean {
    return this.commandHandlers.has(commandType)
  }

  /**
   * Check if a query handler is registered
   */
  hasQueryHandler(queryType: string): boolean {
    return this.queryHandlers.has(queryType)
  }

  /**
   * Get all registered command types
   */
  getRegisteredCommands(): string[] {
    return Array.from(this.commandHandlers.keys())
  }

  /**
   * Get all registered query types
   */
  getRegisteredQueries(): string[] {
    return Array.from(this.queryHandlers.keys())
  }
}

/**
 * Create a pre-configured mediator instance
 * This will be extended as we add more handlers
 */
export function createMediator(): SimpleMediator {
  return new SimpleMediator()
}
