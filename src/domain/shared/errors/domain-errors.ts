/**
 * Domain Errors
 *
 * Typed error classes for domain-specific error handling.
 * All domain errors extend DomainError for consistent error handling.
 */

import { DomainError } from '../types/result'

/**
 * Error codes for standardized error handling
 */
export const ErrorCodes = {
  // Validation errors (4xx range conceptually)
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_INPUT: 'INVALID_INPUT',
  MISSING_REQUIRED_FIELD: 'MISSING_REQUIRED_FIELD',
  INVALID_FORMAT: 'INVALID_FORMAT',
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_PHONE: 'INVALID_PHONE',
  INVALID_AMOUNT: 'INVALID_AMOUNT',

  // Authentication/Authorization errors
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',

  // Resource errors
  NOT_FOUND: 'NOT_FOUND',
  ALREADY_EXISTS: 'ALREADY_EXISTS',
  CONFLICT: 'CONFLICT',

  // Business logic errors
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  VERIFICATION_FAILED: 'VERIFICATION_FAILED',
  DOCUMENT_EXPIRED: 'DOCUMENT_EXPIRED',
  LIMIT_EXCEEDED: 'LIMIT_EXCEEDED',
  INVALID_STATE_TRANSITION: 'INVALID_STATE_TRANSITION',

  // External service errors
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
  BANKING_API_ERROR: 'BANKING_API_ERROR',
  IDENTITY_API_ERROR: 'IDENTITY_API_ERROR',
  PAYMENT_API_ERROR: 'PAYMENT_API_ERROR',
  EMAIL_SERVICE_ERROR: 'EMAIL_SERVICE_ERROR',

  // System errors
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  DATABASE_ERROR: 'DATABASE_ERROR',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
} as const

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]

/**
 * Validation Error - Invalid input data
 */
export class ValidationError extends DomainError {
  readonly code = ErrorCodes.VALIDATION_ERROR
  readonly field?: string
  readonly details?: Record<string, unknown>

  constructor(message: string, field?: string, details?: Record<string, unknown>) {
    super(message)
    this.field = field
    this.details = details
  }
}

/**
 * Not Found Error - Resource doesn't exist
 */
export class NotFoundError extends DomainError {
  readonly code = ErrorCodes.NOT_FOUND
  readonly resourceType: string
  readonly resourceId?: string

  constructor(resourceType: string, resourceId?: string) {
    super(`${resourceType} not found${resourceId ? `: ${resourceId}` : ''}`)
    this.resourceType = resourceType
    this.resourceId = resourceId
  }
}

/**
 * Already Exists Error - Resource already exists
 */
export class AlreadyExistsError extends DomainError {
  readonly code = ErrorCodes.ALREADY_EXISTS
  readonly resourceType: string
  readonly identifier?: string

  constructor(resourceType: string, identifier?: string) {
    super(`${resourceType} already exists${identifier ? `: ${identifier}` : ''}`)
    this.resourceType = resourceType
    this.identifier = identifier
  }
}

/**
 * Unauthorized Error - Not authenticated
 */
export class UnauthorizedError extends DomainError {
  readonly code = ErrorCodes.UNAUTHORIZED

  constructor(message = 'Authentication required') {
    super(message)
  }
}

/**
 * Forbidden Error - Not authorized for action
 */
export class ForbiddenError extends DomainError {
  readonly code = ErrorCodes.FORBIDDEN
  readonly requiredPermission?: string

  constructor(message = 'Access denied', requiredPermission?: string) {
    super(message)
    this.requiredPermission = requiredPermission
  }
}

/**
 * Invalid State Transition Error - Business state machine violation
 */
export class InvalidStateTransitionError extends DomainError {
  readonly code = ErrorCodes.INVALID_STATE_TRANSITION
  readonly currentState: string
  readonly attemptedState: string

  constructor(currentState: string, attemptedState: string, message?: string) {
    super(message ?? `Cannot transition from ${currentState} to ${attemptedState}`)
    this.currentState = currentState
    this.attemptedState = attemptedState
  }
}

/**
 * External Service Error - Third-party API failure
 */
export class ExternalServiceError extends DomainError {
  readonly code: ErrorCode
  readonly service: string
  readonly originalError?: unknown

  constructor(
    service: string,
    message: string,
    code: ErrorCode = ErrorCodes.EXTERNAL_SERVICE_ERROR,
    originalError?: unknown
  ) {
    super(`${service}: ${message}`)
    this.service = service
    this.code = code
    this.originalError = originalError
  }
}

/**
 * Banking API Error - Mono API failure
 */
export class BankingApiError extends ExternalServiceError {
  constructor(message: string, originalError?: unknown) {
    super('Mono Banking API', message, ErrorCodes.BANKING_API_ERROR, originalError)
  }
}

/**
 * Identity API Error - Dojah API failure
 */
export class IdentityApiError extends ExternalServiceError {
  constructor(message: string, originalError?: unknown) {
    super('Dojah Identity API', message, ErrorCodes.IDENTITY_API_ERROR, originalError)
  }
}

/**
 * Payment API Error - Paystack API failure
 */
export class PaymentApiError extends ExternalServiceError {
  constructor(message: string, originalError?: unknown) {
    super('Paystack Payment API', message, ErrorCodes.PAYMENT_API_ERROR, originalError)
  }
}

/**
 * Email Service Error - Resend API failure
 */
export class EmailServiceError extends ExternalServiceError {
  constructor(message: string, originalError?: unknown) {
    super('Resend Email Service', message, ErrorCodes.EMAIL_SERVICE_ERROR, originalError)
  }
}

/**
 * Database Error - Supabase/PostgreSQL failure
 */
export class DatabaseError extends DomainError {
  readonly code = ErrorCodes.DATABASE_ERROR
  readonly originalError?: unknown

  constructor(message: string, originalError?: unknown) {
    super(message)
    this.originalError = originalError
  }
}

/**
 * Verification Failed Error - Document/identity verification failure
 */
export class VerificationFailedError extends DomainError {
  readonly code = ErrorCodes.VERIFICATION_FAILED
  readonly reason?: string
  readonly riskLevel?: string

  constructor(message: string, reason?: string, riskLevel?: string) {
    super(message)
    this.reason = reason
    this.riskLevel = riskLevel
  }
}

/**
 * Limit Exceeded Error - Rate limit or quota exceeded
 */
export class LimitExceededError extends DomainError {
  readonly code = ErrorCodes.LIMIT_EXCEEDED
  readonly limitType: string
  readonly currentValue?: number
  readonly maxValue?: number

  constructor(limitType: string, currentValue?: number, maxValue?: number) {
    const message = maxValue
      ? `${limitType} limit exceeded: ${currentValue}/${maxValue}`
      : `${limitType} limit exceeded`
    super(message)
    this.limitType = limitType
    this.currentValue = currentValue
    this.maxValue = maxValue
  }
}

/**
 * Generic Domain Error - For domain-specific errors without specialized class
 */
export class GenericDomainError extends DomainError {
  readonly code: ErrorCode
  readonly context?: string

  constructor(context: string, message: string, code: ErrorCode = ErrorCodes.INTERNAL_ERROR) {
    super(`${context}: ${message}`)
    this.context = context
    this.code = code
  }
}
