/**
 * Audit Repository Errors
 *
 * Domain-specific error types for audit log repository operations.
 * Note: Audit logs are immutable - no update or delete operations allowed.
 */

import { DomainError } from '@/domain/shared/types/result'

/**
 * Error codes for audit repository operations
 */
export const AuditErrorCodes = {
  AUDIT_LOG_NOT_FOUND: 'AUDIT_LOG_NOT_FOUND',
  AUDIT_LOG_PERSISTENCE_ERROR: 'AUDIT_LOG_PERSISTENCE_ERROR',
  AUDIT_LOG_VALIDATION_ERROR: 'AUDIT_LOG_VALIDATION_ERROR',
  AUDIT_LOG_IMMUTABLE: 'AUDIT_LOG_IMMUTABLE',
  AUDIT_LOG_QUERY_ERROR: 'AUDIT_LOG_QUERY_ERROR',
} as const

export type AuditErrorCode = (typeof AuditErrorCodes)[keyof typeof AuditErrorCodes]

/**
 * Audit Log Not Found Error
 */
export class AuditLogNotFoundError extends DomainError {
  readonly code = AuditErrorCodes.AUDIT_LOG_NOT_FOUND
  readonly auditLogId?: string
  readonly correlationId?: string
  readonly sourceEventId?: string
  readonly resourceType = 'AuditLog'
  readonly resourceId?: string

  constructor(id: string) {
    super(`AuditLog not found: ${id}`)
    this.auditLogId = id
    this.resourceId = id
  }

  static byCorrelationId(correlationId: string): AuditLogNotFoundError {
    const error = new AuditLogNotFoundError(`correlation:${correlationId}`)
    ;(error as { correlationId: string }).correlationId = correlationId
    return error
  }

  static bySourceEventId(sourceEventId: string): AuditLogNotFoundError {
    const error = new AuditLogNotFoundError(`event:${sourceEventId}`)
    ;(error as { sourceEventId: string }).sourceEventId = sourceEventId
    return error
  }
}

/**
 * Audit Log Persistence Error
 */
export class AuditLogPersistenceError extends DomainError {
  readonly code = AuditErrorCodes.AUDIT_LOG_PERSISTENCE_ERROR
  readonly operation: 'save' | 'saveBatch' | 'query'
  readonly auditLogId?: string
  readonly cause?: unknown

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'saveBatch' | 'query'; auditLogId?: string }
  ) {
    super(message)
    this.operation = options?.operation ?? 'query'
    this.auditLogId = options?.auditLogId
    this.cause = cause
  }
}

/**
 * Audit Log Validation Error
 */
export class AuditLogValidationError extends DomainError {
  readonly code = AuditErrorCodes.AUDIT_LOG_VALIDATION_ERROR
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Audit Log Immutable Error
 *
 * Thrown when attempting to modify or delete an audit log.
 * Audit logs are immutable by design for compliance and security.
 */
export class AuditLogImmutableError extends DomainError {
  readonly code = AuditErrorCodes.AUDIT_LOG_IMMUTABLE
  readonly auditLogId: string
  readonly attemptedOperation: 'update' | 'delete'

  constructor(auditLogId: string, attemptedOperation: 'update' | 'delete') {
    super(
      `Audit log ${auditLogId} is immutable and cannot be ${attemptedOperation === 'update' ? 'updated' : 'deleted'}`
    )
    this.auditLogId = auditLogId
    this.attemptedOperation = attemptedOperation
  }
}

/**
 * Audit Log Query Error
 *
 * Thrown when audit log query fails due to invalid parameters or timeout.
 */
export class AuditLogQueryError extends DomainError {
  readonly code = AuditErrorCodes.AUDIT_LOG_QUERY_ERROR
  readonly queryType?: string
  readonly filters?: Record<string, unknown>
  readonly cause?: unknown

  constructor(
    message: string,
    options?: { queryType?: string; filters?: Record<string, unknown>; cause?: unknown }
  ) {
    super(message)
    this.queryType = options?.queryType
    this.filters = options?.filters
    this.cause = options?.cause
  }
}
