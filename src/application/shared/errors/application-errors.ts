/**
 * Application Layer Errors
 *
 * These errors represent failures at the application layer:
 * - Use case validation failures
 * - Authorization failures
 * - External service failures
 * - Handler routing failures
 *
 * All application errors extend DomainError for Result<T, E> compatibility.
 */

import { DomainError } from '@/domain/shared/types'

/**
 * Application error codes (extend domain error codes)
 */
export const AppErrorCodes = {
  // Handler errors
  HANDLER_NOT_FOUND: 'HANDLER_NOT_FOUND',
  COMMAND_EXECUTION_FAILED: 'COMMAND_EXECUTION_FAILED',
  QUERY_EXECUTION_FAILED: 'QUERY_EXECUTION_FAILED',

  // Application validation
  APP_VALIDATION_ERROR: 'APP_VALIDATION_ERROR',

  // Application-level authorization
  APP_UNAUTHORIZED: 'APP_UNAUTHORIZED',

  // External service errors
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  SERVICE_TIMEOUT: 'SERVICE_TIMEOUT',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',

  // State errors
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',

  // Persistence errors
  PERSISTENCE_ERROR: 'PERSISTENCE_ERROR',
  NOT_FOUND: 'NOT_FOUND',

  // Token errors
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',

  // Saga errors
  SAGA_FAILED: 'SAGA_FAILED',
  SAGA_COMPENSATION_FAILED: 'SAGA_COMPENSATION_FAILED',

  // Generic
  APPLICATION_ERROR: 'APPLICATION_ERROR',
} as const

export type AppErrorCode = (typeof AppErrorCodes)[keyof typeof AppErrorCodes]

/**
 * Base application error - extends DomainError for Result compatibility
 */
export class ApplicationError extends DomainError {
  readonly code: AppErrorCode
  readonly timestamp: Date
  readonly cause?: Error

  constructor(code: AppErrorCode, message: string, cause?: Error) {
    super(message)
    this.name = 'ApplicationError'
    this.code = code
    this.timestamp = new Date()
    this.cause = cause
  }
}

/**
 * Validation error for invalid command/query parameters
 */
export class AppValidationError extends ApplicationError {
  readonly field?: string
  readonly details?: Record<string, string[]>

  constructor(message: string, field?: string, details?: Record<string, string[]>) {
    super(AppErrorCodes.APP_VALIDATION_ERROR, message)
    this.name = 'AppValidationError'
    this.field = field
    this.details = details
  }

  static fromField(field: string, message: string): AppValidationError {
    return new AppValidationError(message, field)
  }

  static fromDetails(details: Record<string, string[]>): AppValidationError {
    const fieldErrors = Object.entries(details)
      .map(([f, errors]) => `${f}: ${errors.join(', ')}`)
      .join('; ')
    return new AppValidationError(`Validation failed: ${fieldErrors}`, undefined, details)
  }
}

/**
 * Handler not found error - no handler registered for command/query
 */
export class HandlerNotFoundError extends ApplicationError {
  constructor(message: string) {
    super(AppErrorCodes.HANDLER_NOT_FOUND, message)
    this.name = 'HandlerNotFoundError'
  }
}

/**
 * External service error (Dojah, Mono, etc.)
 */
export class ExternalServiceError extends ApplicationError {
  readonly serviceName: string
  readonly statusCode?: number
  readonly serviceError?: unknown

  constructor(serviceName: string, message: string, statusCode?: number, serviceError?: unknown) {
    super(AppErrorCodes.EXTERNAL_SERVICE_ERROR, `${serviceName} error: ${message}`)
    this.name = 'ExternalServiceError'
    this.serviceName = serviceName
    this.statusCode = statusCode
    this.serviceError = serviceError
  }

  static timeout(serviceName: string): ExternalServiceError {
    return new ExternalServiceError(serviceName, 'Request timed out', 408)
  }

  static unavailable(serviceName: string): ExternalServiceError {
    return new ExternalServiceError(serviceName, 'Service unavailable', 503)
  }
}

/**
 * Conflict error - operation conflicts with current state
 */
export class ConflictError extends ApplicationError {
  readonly conflictType: string

  constructor(message: string, conflictType: string = 'STATE_CONFLICT') {
    super(AppErrorCodes.CONFLICT, message)
    this.name = 'ConflictError'
    this.conflictType = conflictType
  }

  static duplicateResource(resourceType: string, identifier: string): ConflictError {
    return new ConflictError(
      `${resourceType} already exists: ${identifier}`,
      'DUPLICATE_RESOURCE'
    )
  }

  static staleData(resourceType: string): ConflictError {
    return new ConflictError(
      `${resourceType} has been modified by another process`,
      'STALE_DATA'
    )
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends ApplicationError {
  readonly retryAfter?: number

  constructor(message: string, retryAfter?: number) {
    super(AppErrorCodes.RATE_LIMITED, message)
    this.name = 'RateLimitError'
    this.retryAfter = retryAfter
  }
}

/**
 * Saga execution failed error
 *
 * Used when a saga fails during execution. Contains additional context
 * about the saga execution state for debugging and potential recovery.
 */
export class SagaFailedError extends ApplicationError {
  readonly sagaId?: string
  readonly sagaName?: string
  readonly executedSteps: string[]
  readonly compensatedSteps: string[]
  readonly partialState?: Record<string, unknown>

  constructor(
    message: string,
    options?: {
      sagaId?: string
      sagaName?: string
      executedSteps?: string[]
      compensatedSteps?: string[]
      partialState?: Record<string, unknown>
      cause?: Error
    }
  ) {
    super(AppErrorCodes.SAGA_FAILED, message, options?.cause)
    this.name = 'SagaFailedError'
    this.sagaId = options?.sagaId
    this.sagaName = options?.sagaName
    this.executedSteps = options?.executedSteps ?? []
    this.compensatedSteps = options?.compensatedSteps ?? []
    this.partialState = options?.partialState
  }

  /**
   * Check if the saga was fully compensated
   */
  get isFullyCompensated(): boolean {
    return this.executedSteps.length === this.compensatedSteps.length
  }

  /**
   * Get steps that were not compensated
   */
  get uncompensatedSteps(): string[] {
    return this.executedSteps.filter((step) => !this.compensatedSteps.includes(step))
  }
}

/**
 * Saga compensation failed error
 *
 * Used when saga compensation fails, leaving the system in an inconsistent state.
 * This is a critical error that may require manual intervention.
 */
export class SagaCompensationFailedError extends ApplicationError {
  readonly sagaId?: string
  readonly sagaName?: string
  readonly failedCompensationSteps: string[]
  readonly successfulCompensationSteps: string[]

  constructor(
    message: string,
    options?: {
      sagaId?: string
      sagaName?: string
      failedCompensationSteps?: string[]
      successfulCompensationSteps?: string[]
      cause?: Error
    }
  ) {
    super(AppErrorCodes.SAGA_COMPENSATION_FAILED, message, options?.cause)
    this.name = 'SagaCompensationFailedError'
    this.sagaId = options?.sagaId
    this.sagaName = options?.sagaName
    this.failedCompensationSteps = options?.failedCompensationSteps ?? []
    this.successfulCompensationSteps = options?.successfulCompensationSteps ?? []
  }
}
