/**
 * Saga Step Interface and Implementation
 *
 * Represents a single step in a saga with execute and compensate operations.
 */

import { Result, DomainError } from '@/domain/shared/types'

/**
 * Saga step execution context
 * Contains metadata about the execution environment
 */
export interface SagaExecutionContext {
  readonly sagaId: string
  readonly sagaName: string
  readonly correlationId: string
  readonly startedAt: Date
  readonly stepIndex: number
  readonly attemptNumber: number
}

/**
 * Interface for a saga step
 *
 * Each step has:
 * - name: Unique identifier for the step
 * - execute: Forward action that modifies state
 * - compensate: Rollback action that undoes the execute action
 */
export interface SagaStep<TState> {
  /**
   * Unique name identifying this step
   */
  readonly name: string

  /**
   * Optional description for logging/debugging
   */
  readonly description?: string

  /**
   * Execute the step's forward action
   * Returns updated state on success
   */
  execute(
    state: TState,
    context: SagaExecutionContext
  ): Promise<Result<TState, DomainError>>

  /**
   * Compensate (undo) the step's action
   * Called during saga rollback
   */
  compensate(
    state: TState,
    context: SagaExecutionContext
  ): Promise<Result<TState, DomainError>>

  /**
   * Optional: Check if step should be skipped based on current state
   */
  shouldSkip?(state: TState): boolean

  /**
   * Optional: Check if compensation should be skipped
   * (e.g., if execute never actually ran)
   */
  shouldSkipCompensation?(state: TState): boolean
}

/**
 * Builder for creating saga steps with a fluent API
 */
export class SagaStepBuilder<TState> {
  private _name: string = ''
  private _description?: string
  private _execute?: (
    state: TState,
    context: SagaExecutionContext
  ) => Promise<Result<TState, DomainError>>
  private _compensate?: (
    state: TState,
    context: SagaExecutionContext
  ) => Promise<Result<TState, DomainError>>
  private _shouldSkip?: (state: TState) => boolean
  private _shouldSkipCompensation?: (state: TState) => boolean

  /**
   * Set the step name
   */
  name(name: string): this {
    this._name = name
    return this
  }

  /**
   * Set the step description
   */
  description(description: string): this {
    this._description = description
    return this
  }

  /**
   * Set the execute function
   */
  execute(
    fn: (
      state: TState,
      context: SagaExecutionContext
    ) => Promise<Result<TState, DomainError>>
  ): this {
    this._execute = fn
    return this
  }

  /**
   * Set the compensate function
   */
  compensate(
    fn: (
      state: TState,
      context: SagaExecutionContext
    ) => Promise<Result<TState, DomainError>>
  ): this {
    this._compensate = fn
    return this
  }

  /**
   * Set the skip condition
   */
  skipIf(fn: (state: TState) => boolean): this {
    this._shouldSkip = fn
    return this
  }

  /**
   * Set the skip compensation condition
   */
  skipCompensationIf(fn: (state: TState) => boolean): this {
    this._shouldSkipCompensation = fn
    return this
  }

  /**
   * Build the saga step
   */
  build(): SagaStep<TState> {
    if (!this._name) {
      throw new Error('Saga step must have a name')
    }
    if (!this._execute) {
      throw new Error('Saga step must have an execute function')
    }
    if (!this._compensate) {
      throw new Error('Saga step must have a compensate function')
    }

    const name = this._name
    const description = this._description
    const execute = this._execute
    const compensate = this._compensate
    const shouldSkip = this._shouldSkip
    const shouldSkipCompensation = this._shouldSkipCompensation

    return {
      name,
      description,
      execute,
      compensate,
      shouldSkip,
      shouldSkipCompensation,
    }
  }
}

/**
 * Create a new saga step builder
 */
export function createStep<TState>(): SagaStepBuilder<TState> {
  return new SagaStepBuilder<TState>()
}

/**
 * Helper to create a simple saga step
 */
export function sagaStep<TState>(config: {
  name: string
  description?: string
  execute: (
    state: TState,
    context: SagaExecutionContext
  ) => Promise<Result<TState, DomainError>>
  compensate: (
    state: TState,
    context: SagaExecutionContext
  ) => Promise<Result<TState, DomainError>>
  shouldSkip?: (state: TState) => boolean
  shouldSkipCompensation?: (state: TState) => boolean
}): SagaStep<TState> {
  return {
    name: config.name,
    description: config.description,
    execute: config.execute,
    compensate: config.compensate,
    shouldSkip: config.shouldSkip,
    shouldSkipCompensation: config.shouldSkipCompensation,
  }
}

/**
 * Create a no-op compensation step (for steps that don't need compensation)
 */
export function noOpCompensation<TState>(
  _state: TState,
  _context: SagaExecutionContext
): Promise<Result<TState, DomainError>> {
  return Promise.resolve(Result.ok(_state))
}
