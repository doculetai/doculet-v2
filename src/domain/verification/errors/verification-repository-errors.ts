/**
 * Verification Repository Errors
 *
 * Domain-specific error types for verification repository operations.
 * These errors provide precise context for verification-related failures.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for verification repository operations
 */
export const VerificationErrorCodes = {
  VERIFICATION_NOT_FOUND: 'VERIFICATION_NOT_FOUND',
  VERIFICATION_PERSISTENCE_ERROR: 'VERIFICATION_PERSISTENCE_ERROR',
  VERIFICATION_VALIDATION_ERROR: 'VERIFICATION_VALIDATION_ERROR',
  VERIFICATION_ALREADY_EXISTS: 'VERIFICATION_ALREADY_EXISTS',
  VERIFICATION_EXPIRED: 'VERIFICATION_EXPIRED',
  VERIFICATION_INVALID_STATE: 'VERIFICATION_INVALID_STATE',
} as const

export type VerificationErrorCode = (typeof VerificationErrorCodes)[keyof typeof VerificationErrorCodes]

/**
 * Verification Not Found Error
 *
 * Thrown when a verification record cannot be found by ID, document ID, or user ID.
 */
export class VerificationNotFoundError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_NOT_FOUND
  readonly verificationId?: string
  readonly documentId?: string
  readonly userId?: string

  constructor(options: { verificationId?: string; documentId?: string; userId?: string }) {
    const identifier = options.verificationId
      ? `ID: ${options.verificationId}`
      : options.documentId
        ? `Document ID: ${options.documentId}`
        : options.userId
          ? `User ID: ${options.userId}`
          : 'unknown identifier'
    super(`Verification not found for ${identifier}`)
    this.verificationId = options.verificationId
    this.documentId = options.documentId
    this.userId = options.userId
  }
}

/**
 * Verification Persistence Error
 *
 * Thrown when a verification save, update, or delete operation fails.
 */
export class VerificationPersistenceError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly verificationId?: string
  readonly cause?: unknown

  constructor(
    operation: 'save' | 'update' | 'delete' | 'query',
    message: string,
    options?: { verificationId?: string; cause?: unknown }
  ) {
    super(`Verification ${operation} failed: ${message}`)
    this.operation = operation
    this.verificationId = options?.verificationId
    this.cause = options?.cause
  }
}

/**
 * Verification Validation Error
 *
 * Thrown when verification data fails domain validation during repository operation.
 */
export class VerificationValidationError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown
  readonly constraint?: string

  constructor(message: string, options?: { field?: string; value?: unknown; constraint?: string }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
    this.constraint = options?.constraint
  }
}

/**
 * Verification Already Exists Error
 *
 * Thrown when attempting to create a duplicate verification.
 */
export class VerificationAlreadyExistsError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_ALREADY_EXISTS
  readonly documentId?: string
  readonly userId?: string

  constructor(options?: { documentId?: string; userId?: string }) {
    const context = options?.documentId
      ? `for document: ${options.documentId}`
      : options?.userId
        ? `for user: ${options.userId}`
        : ''
    super(`Verification already exists${context ? ` ${context}` : ''}`)
    this.documentId = options?.documentId
    this.userId = options?.userId
  }
}

/**
 * Verification Expired Error
 *
 * Thrown when attempting to access or modify an expired verification.
 */
export class VerificationExpiredError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_EXPIRED
  readonly verificationId: string
  readonly expiredAt: Date

  constructor(verificationId: string, expiredAt: Date) {
    super(`Verification ${verificationId} expired at ${expiredAt.toISOString()}`)
    this.verificationId = verificationId
    this.expiredAt = expiredAt
  }
}

/**
 * Verification Invalid State Error
 *
 * Thrown when a verification is in an invalid state for the requested operation.
 */
export class VerificationInvalidStateError extends DomainError {
  readonly code = VerificationErrorCodes.VERIFICATION_INVALID_STATE
  readonly verificationId: string
  readonly currentState: string
  readonly requiredState?: string
  readonly operation?: string

  constructor(
    verificationId: string,
    currentState: string,
    options?: { requiredState?: string; operation?: string }
  ) {
    const message = options?.operation
      ? `Cannot perform '${options.operation}' on verification ${verificationId}: current state is '${currentState}'${options.requiredState ? `, required: '${options.requiredState}'` : ''}`
      : `Verification ${verificationId} is in invalid state: ${currentState}`
    super(message)
    this.verificationId = verificationId
    this.currentState = currentState
    this.requiredState = options?.requiredState
    this.operation = options?.operation
  }
}
