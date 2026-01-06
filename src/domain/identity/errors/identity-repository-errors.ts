/**
 * Identity Verification Repository Errors
 *
 * Domain-specific error types for identity verification repository operations.
 * These errors provide precise context for identity verification failures.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for identity verification repository operations
 */
export const IdentityErrorCodes = {
  IDENTITY_VERIFICATION_NOT_FOUND: 'IDENTITY_VERIFICATION_NOT_FOUND',
  IDENTITY_VERIFICATION_PERSISTENCE_ERROR: 'IDENTITY_VERIFICATION_PERSISTENCE_ERROR',
  IDENTITY_VERIFICATION_VALIDATION_ERROR: 'IDENTITY_VERIFICATION_VALIDATION_ERROR',
  IDENTITY_VERIFICATION_ALREADY_EXISTS: 'IDENTITY_VERIFICATION_ALREADY_EXISTS',
  IDENTITY_VERIFICATION_EXPIRED: 'IDENTITY_VERIFICATION_EXPIRED',
  IDENTITY_VERIFICATION_PENDING: 'IDENTITY_VERIFICATION_PENDING',
  IDENTITY_VERIFICATION_FAILED: 'IDENTITY_VERIFICATION_FAILED',
  IDENTITY_DOCUMENT_INVALID: 'IDENTITY_DOCUMENT_INVALID',
} as const

export type IdentityErrorCode = (typeof IdentityErrorCodes)[keyof typeof IdentityErrorCodes]

/**
 * Identity Verification Not Found Error
 *
 * Thrown when an identity verification record cannot be found.
 */
export class IdentityVerificationNotFoundError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_NOT_FOUND
  readonly verificationId?: string
  readonly userId?: string

  constructor(options: { verificationId?: string; userId?: string }) {
    const identifier = options.verificationId
      ? `ID: ${options.verificationId}`
      : options.userId
        ? `User ID: ${options.userId}`
        : 'unknown identifier'
    super(`Identity verification not found for ${identifier}`)
    this.verificationId = options.verificationId
    this.userId = options.userId
  }
}

/**
 * Identity Verification Persistence Error
 *
 * Thrown when an identity verification save, update, or delete operation fails.
 */
export class IdentityVerificationPersistenceError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_PERSISTENCE_ERROR
  readonly operation: 'save' | 'update' | 'delete' | 'query'
  readonly verificationId?: string
  readonly cause?: unknown

  constructor(
    operation: 'save' | 'update' | 'delete' | 'query',
    message: string,
    options?: { verificationId?: string; cause?: unknown }
  ) {
    super(`Identity verification ${operation} failed: ${message}`)
    this.operation = operation
    this.verificationId = options?.verificationId
    this.cause = options?.cause
  }
}

/**
 * Identity Verification Validation Error
 *
 * Thrown when identity verification data fails domain validation.
 */
export class IdentityVerificationValidationError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_VALIDATION_ERROR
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
 * Identity Verification Already Exists Error
 *
 * Thrown when a user already has a pending or completed identity verification.
 */
export class IdentityVerificationAlreadyExistsError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_ALREADY_EXISTS
  readonly userId: string
  readonly existingStatus?: string

  constructor(userId: string, existingStatus?: string) {
    const statusInfo = existingStatus ? ` (status: ${existingStatus})` : ''
    super(`Identity verification already exists for user: ${userId}${statusInfo}`)
    this.userId = userId
    this.existingStatus = existingStatus
  }
}

/**
 * Identity Verification Expired Error
 *
 * Thrown when an identity verification has expired.
 */
export class IdentityVerificationExpiredError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_EXPIRED
  readonly verificationId: string
  readonly expiredAt: Date

  constructor(verificationId: string, expiredAt: Date) {
    super(`Identity verification ${verificationId} expired at ${expiredAt.toISOString()}`)
    this.verificationId = verificationId
    this.expiredAt = expiredAt
  }
}

/**
 * Identity Verification Pending Error
 *
 * Thrown when attempting an operation that requires completed verification but verification is pending.
 */
export class IdentityVerificationPendingError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_PENDING
  readonly userId: string
  readonly verificationId?: string

  constructor(userId: string, verificationId?: string) {
    super(`Identity verification is still pending for user: ${userId}`)
    this.userId = userId
    this.verificationId = verificationId
  }
}

/**
 * Identity Verification Failed Error
 *
 * Thrown when identity verification has failed and cannot proceed.
 */
export class IdentityVerificationFailedError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_VERIFICATION_FAILED
  readonly verificationId: string
  readonly reason?: string
  readonly failedAt?: Date

  constructor(verificationId: string, options?: { reason?: string; failedAt?: Date }) {
    const reasonInfo = options?.reason ? `: ${options.reason}` : ''
    super(`Identity verification ${verificationId} failed${reasonInfo}`)
    this.verificationId = verificationId
    this.reason = options?.reason
    this.failedAt = options?.failedAt
  }
}

/**
 * Identity Document Invalid Error
 *
 * Thrown when an identity document (BVN, NIN, etc.) is invalid.
 */
export class IdentityDocumentInvalidError extends DomainError {
  readonly code = IdentityErrorCodes.IDENTITY_DOCUMENT_INVALID
  readonly documentType: string
  readonly reason?: string

  constructor(documentType: string, reason?: string) {
    super(`Invalid ${documentType}${reason ? `: ${reason}` : ''}`)
    this.documentType = documentType
    this.reason = reason
  }
}
