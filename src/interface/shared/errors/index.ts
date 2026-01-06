/**
 * Frontend Error Types
 *
 * Error types and utilities for handling errors in the interface layer.
 * Provides consistent error handling across all feature modules.
 */

// ============================================================================
// Base Error Types
// ============================================================================

/**
 * Frontend error codes
 */
export type FrontendErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'VALIDATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'AUTHORIZATION_ERROR'
  | 'NOT_FOUND_ERROR'
  | 'CONFLICT_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'SERVER_ERROR'
  | 'UNKNOWN_ERROR'

/**
 * Base frontend error class
 */
export class FrontendError extends Error {
  constructor(
    public code: FrontendErrorCode,
    message: string,
    public details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'FrontendError'
  }

  /**
   * Check if error is retryable
   */
  get isRetryable(): boolean {
    return ['NETWORK_ERROR', 'TIMEOUT_ERROR', 'SERVER_ERROR'].includes(this.code)
  }

  /**
   * Get user-friendly message
   */
  get userMessage(): string {
    switch (this.code) {
      case 'NETWORK_ERROR':
        return 'Unable to connect. Please check your internet connection.'
      case 'TIMEOUT_ERROR':
        return 'The request took too long. Please try again.'
      case 'VALIDATION_ERROR':
        return this.message || 'Please check your input and try again.'
      case 'AUTHENTICATION_ERROR':
        return 'Please sign in to continue.'
      case 'AUTHORIZATION_ERROR':
        return 'You do not have permission to perform this action.'
      case 'NOT_FOUND_ERROR':
        return 'The requested resource was not found.'
      case 'CONFLICT_ERROR':
        return 'This action conflicts with existing data.'
      case 'RATE_LIMIT_ERROR':
        return 'Too many requests. Please wait a moment and try again.'
      case 'SERVER_ERROR':
        return 'Something went wrong on our end. Please try again later.'
      default:
        return 'An unexpected error occurred. Please try again.'
    }
  }
}

// ============================================================================
// Specific Error Classes
// ============================================================================

/**
 * Network error (no connectivity)
 */
export class NetworkError extends FrontendError {
  constructor(message = 'Network request failed') {
    super('NETWORK_ERROR', message)
    this.name = 'NetworkError'
  }
}

/**
 * Request timeout error
 */
export class TimeoutError extends FrontendError {
  constructor(message = 'Request timed out') {
    super('TIMEOUT_ERROR', message)
    this.name = 'TimeoutError'
  }
}

/**
 * Validation error with field-level details
 */
export class ValidationError extends FrontendError {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>
  ) {
    super('VALIDATION_ERROR', message, { fieldErrors })
    this.name = 'ValidationError'
  }
}

/**
 * Authentication error (not logged in)
 */
export class AuthenticationError extends FrontendError {
  constructor(message = 'Authentication required') {
    super('AUTHENTICATION_ERROR', message)
    this.name = 'AuthenticationError'
  }
}

/**
 * Authorization error (not permitted)
 */
export class AuthorizationError extends FrontendError {
  constructor(message = 'Not authorized') {
    super('AUTHORIZATION_ERROR', message)
    this.name = 'AuthorizationError'
  }
}

/**
 * Not found error
 */
export class NotFoundError extends FrontendError {
  constructor(message = 'Resource not found') {
    super('NOT_FOUND_ERROR', message)
    this.name = 'NotFoundError'
  }
}

/**
 * Conflict error (duplicate, etc.)
 */
export class ConflictError extends FrontendError {
  constructor(message: string) {
    super('CONFLICT_ERROR', message)
    this.name = 'ConflictError'
  }
}

/**
 * Rate limit error
 */
export class RateLimitError extends FrontendError {
  constructor(
    message = 'Rate limit exceeded',
    public retryAfter?: number
  ) {
    super('RATE_LIMIT_ERROR', message, { retryAfter })
    this.name = 'RateLimitError'
  }
}

/**
 * Server error
 */
export class ServerError extends FrontendError {
  constructor(message = 'Internal server error') {
    super('SERVER_ERROR', message)
    this.name = 'ServerError'
  }
}

// ============================================================================
// Error Utilities
// ============================================================================

/**
 * Check if an error is a FrontendError
 */
export function isFrontendError(error: unknown): error is FrontendError {
  return error instanceof FrontendError
}

/**
 * Convert HTTP status to error
 */
export function httpStatusToError(status: number, message?: string): FrontendError {
  switch (status) {
    case 400:
      return new ValidationError(message || 'Invalid request')
    case 401:
      return new AuthenticationError(message)
    case 403:
      return new AuthorizationError(message)
    case 404:
      return new NotFoundError(message)
    case 409:
      return new ConflictError(message || 'Conflict')
    case 429:
      return new RateLimitError(message)
    case 500:
    case 502:
    case 503:
    case 504:
      return new ServerError(message)
    default:
      return new FrontendError('UNKNOWN_ERROR', message || 'Unknown error')
  }
}

/**
 * Extract error message from unknown error
 */
export function getErrorMessage(error: unknown): string {
  if (error instanceof FrontendError) {
    return error.userMessage
  }
  if (error instanceof Error) {
    return error.message
  }
  if (typeof error === 'string') {
    return error
  }
  return 'An unexpected error occurred'
}

/**
 * Check if error is retryable
 */
export function isRetryableError(error: unknown): boolean {
  if (error instanceof FrontendError) {
    return error.isRetryable
  }
  if (error instanceof Error && error.name === 'TypeError') {
    // Network errors in fetch throw TypeError
    return true
  }
  return false
}
