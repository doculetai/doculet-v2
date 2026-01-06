/**
 * Document Repository Errors
 *
 * Domain-specific error types for document repository operations.
 * These errors provide precise context for document-related failures.
 */

import { DomainError } from '@/domain/shared/types/result'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'

/**
 * Error codes for document repository operations
 */
export const DocumentErrorCodes = {
  DOCUMENT_NOT_FOUND: 'DOCUMENT_NOT_FOUND',
  DOCUMENT_PERSISTENCE_ERROR: 'DOCUMENT_PERSISTENCE_ERROR',
  DOCUMENT_VALIDATION_ERROR: 'DOCUMENT_VALIDATION_ERROR',
  DOCUMENT_ALREADY_EXISTS: 'DOCUMENT_ALREADY_EXISTS',
  DOCUMENT_EXPIRED: 'DOCUMENT_EXPIRED',
  DOCUMENT_ACCESS_DENIED: 'DOCUMENT_ACCESS_DENIED',
  DOCUMENT_INVALID_TYPE: 'DOCUMENT_INVALID_TYPE',
  DOCUMENT_SHARE_TOKEN_INVALID: 'DOCUMENT_SHARE_TOKEN_INVALID',
} as const

export type DocumentErrorCode = (typeof DocumentErrorCodes)[keyof typeof DocumentErrorCodes]

/**
 * Document Not Found Error
 *
 * Thrown when a document cannot be found by ID or share token.
 * Extends NotFoundError for backward compatibility.
 */
export class DocumentNotFoundError extends NotFoundError {
  readonly documentId?: string
  readonly shareToken?: string

  constructor(id: string) {
    super('Document', id)
    this.documentId = id
  }

  static byShareToken(token: string): DocumentNotFoundError {
    const error = new DocumentNotFoundError(`share:${token}`)
    ;(error as { shareToken: string }).shareToken = token
    return error
  }
}

/**
 * Document Persistence Error
 *
 * Thrown when a document save, update, or delete operation fails.
 * Extends DatabaseError for backward compatibility.
 */
export class DocumentPersistenceError extends DatabaseError {
  readonly operation: 'save' | 'update' | 'delete' | 'hardDelete' | 'query'
  readonly documentId?: string

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'hardDelete' | 'query'; documentId?: string }
  ) {
    super(message, cause)
    this.operation = options?.operation ?? 'query'
    this.documentId = options?.documentId
  }
}

/**
 * Document Validation Error
 *
 * Thrown when document data fails domain validation.
 */
export class DocumentValidationError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_VALIDATION_ERROR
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
 * Document Already Exists Error
 *
 * Thrown when attempting to create a document that already exists.
 */
export class DocumentAlreadyExistsError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_ALREADY_EXISTS
  readonly documentId?: string
  readonly userId?: string

  constructor(options: { documentId?: string; userId?: string }) {
    const context = options.documentId
      ? `ID: ${options.documentId}`
      : options.userId
        ? `for user: ${options.userId}`
        : ''
    super(`Document already exists${context ? `: ${context}` : ''}`)
    this.documentId = options.documentId
    this.userId = options.userId
  }
}

/**
 * Document Expired Error
 *
 * Thrown when attempting to access or share an expired document.
 */
export class DocumentExpiredError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_EXPIRED
  readonly documentId: string
  readonly expiredAt: Date

  constructor(documentId: string, expiredAt: Date) {
    super(`Document ${documentId} expired at ${expiredAt.toISOString()}`)
    this.documentId = documentId
    this.expiredAt = expiredAt
  }
}

/**
 * Document Access Denied Error
 *
 * Thrown when user doesn't have permission to access a document.
 */
export class DocumentAccessDeniedError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_ACCESS_DENIED
  readonly documentId: string
  readonly userId: string
  readonly requiredPermission?: string

  constructor(documentId: string, userId: string, requiredPermission?: string) {
    super(
      `Access denied to document ${documentId} for user ${userId}${requiredPermission ? ` (requires: ${requiredPermission})` : ''}`
    )
    this.documentId = documentId
    this.userId = userId
    this.requiredPermission = requiredPermission
  }
}

/**
 * Document Invalid Type Error
 *
 * Thrown when document type is not supported or valid.
 */
export class DocumentInvalidTypeError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_INVALID_TYPE
  readonly documentType: string
  readonly allowedTypes?: string[]

  constructor(documentType: string, allowedTypes?: string[]) {
    const allowedInfo = allowedTypes?.length ? `. Allowed: ${allowedTypes.join(', ')}` : ''
    super(`Invalid document type: ${documentType}${allowedInfo}`)
    this.documentType = documentType
    this.allowedTypes = allowedTypes
  }
}

/**
 * Document Share Token Invalid Error
 *
 * Thrown when a document share token is invalid or expired.
 */
export class DocumentShareTokenInvalidError extends DomainError {
  readonly code = DocumentErrorCodes.DOCUMENT_SHARE_TOKEN_INVALID
  readonly token: string
  readonly reason?: 'expired' | 'revoked' | 'invalid'

  constructor(token: string, reason?: 'expired' | 'revoked' | 'invalid') {
    const reasonInfo = reason ? ` (${reason})` : ''
    super(`Invalid document share token${reasonInfo}`)
    this.token = token
    this.reason = reason
  }
}
