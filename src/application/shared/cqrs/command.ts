/**
 * Command Pattern Interfaces
 *
 * Commands represent intentions to change system state.
 * Each command has exactly one handler that processes it.
 */

import type { Result } from '@/domain/shared/types'
import type { ApplicationError } from '../errors/application-errors'

/**
 * Base command interface
 *
 * @typeParam TResult - The type returned on successful execution (void for side-effect only commands)
 */
export interface ICommand<TResult = void> {
  /** Phantom type marker - ensures type parameter is captured */
  readonly _resultType?: TResult
  /**
   * Unique identifier for this command type.
   * Used by the mediator to route to the correct handler.
   */
  readonly commandType: string
}

/**
 * Command handler interface
 *
 * Handlers contain the business logic for processing commands.
 * They should:
 * - Validate the command
 * - Load required aggregates
 * - Execute domain logic
 * - Persist changes
 * - Return success or failure
 *
 * @typeParam TCommand - The command type this handler processes
 * @typeParam TResult - The result type on success
 */
export interface ICommandHandler<TCommand extends ICommand<TResult>, TResult = void> {
  /**
   * Execute the command and return a Result
   */
  execute(command: TCommand): Promise<Result<TResult, ApplicationError>>

  /**
   * The command type this handler processes.
   * Must match the commandType of the commands it handles.
   */
  readonly handlesCommand: string
}

/**
 * Base class for commands with common functionality
 */
export abstract class BaseCommand<TResult = void> implements ICommand<TResult> {
  abstract readonly commandType: string

  /**
   * Unique correlation ID for tracing this command through the system
   */
  readonly correlationId: string

  /**
   * When this command was created
   */
  readonly timestamp: Date

  constructor(correlationId?: string) {
    this.correlationId = correlationId ?? crypto.randomUUID()
    this.timestamp = new Date()
  }
}
