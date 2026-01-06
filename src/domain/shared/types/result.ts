/**
 * Result Pattern - Type-safe error handling without exceptions
 *
 * The Result type forces explicit handling of success and error cases,
 * eliminating unexpected runtime errors and providing clear error context.
 *
 * @example
 * ```typescript
 * function divide(a: number, b: number): Result<number, DivisionError> {
 *   if (b === 0) {
 *     return Result.fail(new DivisionError('Cannot divide by zero'))
 *   }
 *   return Result.ok(a / b)
 * }
 *
 * const result = divide(10, 2)
 * if (result.isOk()) {
 *   console.log(result.value) // 5
 * } else {
 *   console.error(result.error.message)
 * }
 * ```
 */

/**
 * Base error class for domain errors
 */
export abstract class DomainError extends Error {
  abstract readonly code: string

  constructor(message: string) {
    super(message)
    this.name = this.constructor.name
    Object.setPrototypeOf(this, new.target.prototype)
  }

  toJSON(): { code: string; message: string; name: string } {
    return {
      code: this.code,
      message: this.message,
      name: this.name,
    }
  }
}

/**
 * Success result container
 */
interface OkResult<T> {
  readonly _tag: 'Ok'
  readonly value: T
}

/**
 * Error result container
 */
interface ErrResult<E extends DomainError> {
  readonly _tag: 'Err'
  readonly error: E
}

/**
 * Result type - Either success with value or failure with error
 */
export type Result<T, E extends DomainError = DomainError> = OkResult<T> | ErrResult<E>

/**
 * Result factory and utility methods
 */
export const Result = {
  /**
   * Create a success result
   */
  ok<T>(value: T): OkResult<T> {
    return { _tag: 'Ok', value }
  },

  /**
   * Create a failure result
   */
  fail<E extends DomainError>(error: E): ErrResult<E> {
    return { _tag: 'Err', error }
  },

  /**
   * Check if result is success
   */
  isOk<T, E extends DomainError>(result: Result<T, E>): result is OkResult<T> {
    return result._tag === 'Ok'
  },

  /**
   * Check if result is failure
   */
  isErr<T, E extends DomainError>(result: Result<T, E>): result is ErrResult<E> {
    return result._tag === 'Err'
  },

  /**
   * Map over success value
   */
  map<T, U, E extends DomainError>(
    result: Result<T, E>,
    fn: (value: T) => U
  ): Result<U, E> {
    if (Result.isOk(result)) {
      return Result.ok(fn(result.value))
    }
    return result
  },

  /**
   * Flat map over success value (for chaining Results)
   */
  flatMap<T, U, E extends DomainError>(
    result: Result<T, E>,
    fn: (value: T) => Result<U, E>
  ): Result<U, E> {
    if (Result.isOk(result)) {
      return fn(result.value)
    }
    return result
  },

  /**
   * Get value or throw (use sparingly, prefer pattern matching)
   */
  unwrap<T, E extends DomainError>(result: Result<T, E>): T {
    if (Result.isOk(result)) {
      return result.value
    }
    throw result.error
  },

  /**
   * Get value or default
   */
  unwrapOr<T, E extends DomainError>(result: Result<T, E>, defaultValue: T): T {
    if (Result.isOk(result)) {
      return result.value
    }
    return defaultValue
  },

  /**
   * Combine multiple results into a single result
   */
  all<T extends readonly Result<unknown, DomainError>[]>(
    results: T
  ): Result<
    { [K in keyof T]: T[K] extends Result<infer U, DomainError> ? U : never },
    T[number] extends Result<unknown, infer E> ? E : never
  > {
    const values: unknown[] = []
    for (const result of results) {
      if (Result.isErr(result)) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return result as any
      }
      values.push(result.value)
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return Result.ok(values as any)
  },

  /**
   * Try-catch wrapper that returns Result
   */
  tryCatch<T, E extends DomainError>(
    fn: () => T,
    onError: (error: unknown) => E
  ): Result<T, E> {
    try {
      return Result.ok(fn())
    } catch (error) {
      return Result.fail(onError(error))
    }
  },

  /**
   * Async try-catch wrapper that returns Result
   */
  async tryCatchAsync<T, E extends DomainError>(
    fn: () => Promise<T>,
    onError: (error: unknown) => E
  ): Promise<Result<T, E>> {
    try {
      const value = await fn()
      return Result.ok(value)
    } catch (error) {
      return Result.fail(onError(error))
    }
  },
} as const

/**
 * Async Result type alias
 */
export type AsyncResult<T, E extends DomainError = DomainError> = Promise<Result<T, E>>
