/**
 * User Repository Errors
 *
 * Domain-specific error types for user repository operations.
 * These errors provide precise context for user-related failures.
 */

import { DomainError } from '@/domain/shared/types/result'
import { NotFoundError, DatabaseError } from '@/domain/shared/errors'

/**
 * Error codes for user repository operations
 */
export const UserErrorCodes = {
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_PERSISTENCE_ERROR: 'USER_PERSISTENCE_ERROR',
  USER_VALIDATION_ERROR: 'USER_VALIDATION_ERROR',
  USER_ALREADY_EXISTS: 'USER_ALREADY_EXISTS',
  USER_EMAIL_IN_USE: 'USER_EMAIL_IN_USE',
  USER_SUSPENDED: 'USER_SUSPENDED',
  USER_DELETED: 'USER_DELETED',
} as const

export type UserErrorCode = (typeof UserErrorCodes)[keyof typeof UserErrorCodes]

/**
 * User Not Found Error
 *
 * Thrown when a user cannot be found by ID, email, or auth ID.
 * Extends NotFoundError for backward compatibility.
 */
export class UserNotFoundError extends NotFoundError {
  readonly userId?: string
  readonly email?: string
  readonly authId?: string

  constructor(identifier: string) {
    super('User', identifier)
    // Try to determine the type of identifier
    if (identifier.includes('@')) {
      this.email = identifier
    } else {
      this.userId = identifier
    }
  }

  static byId(userId: string): UserNotFoundError {
    return new UserNotFoundError(userId)
  }

  static byEmail(email: string): UserNotFoundError {
    return new UserNotFoundError(email)
  }

  static byAuthId(authId: string): UserNotFoundError {
    const error = new UserNotFoundError(`auth:${authId}`)
    ;(error as { authId: string }).authId = authId
    return error
  }
}

/**
 * User Persistence Error
 *
 * Thrown when a user save, update, or delete operation fails.
 * Extends DatabaseError for backward compatibility.
 */
export class UserPersistenceError extends DatabaseError {
  readonly operation: 'save' | 'update' | 'delete' | 'hardDelete' | 'query'
  readonly userId?: string

  constructor(
    message: string,
    cause?: unknown,
    options?: { operation?: 'save' | 'update' | 'delete' | 'hardDelete' | 'query'; userId?: string }
  ) {
    super(message, cause)
    this.operation = options?.operation ?? 'query'
    this.userId = options?.userId
  }
}

/**
 * User Validation Error
 *
 * Thrown when user data fails domain validation during repository operation.
 */
export class UserValidationError extends DomainError {
  readonly code = UserErrorCodes.USER_VALIDATION_ERROR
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
 * User Already Exists Error
 *
 * Thrown when attempting to create a user that already exists.
 */
export class UserAlreadyExistsError extends DomainError {
  readonly code = UserErrorCodes.USER_ALREADY_EXISTS
  readonly email?: string
  readonly userId?: string

  constructor(identifier: string) {
    super(`User already exists: ${identifier}`)
    if (identifier.includes('@')) {
      this.email = identifier
    } else {
      this.userId = identifier
    }
  }
}

/**
 * User Email In Use Error
 *
 * Thrown when attempting to use an email that's already registered.
 */
export class UserEmailInUseError extends DomainError {
  readonly code = UserErrorCodes.USER_EMAIL_IN_USE
  readonly email: string

  constructor(email: string) {
    super(`Email address is already in use: ${email}`)
    this.email = email
  }
}

/**
 * User Suspended Error
 *
 * Thrown when attempting to perform operations on a suspended user.
 */
export class UserSuspendedError extends DomainError {
  readonly code = UserErrorCodes.USER_SUSPENDED
  readonly userId: string
  readonly suspendedAt?: Date
  readonly reason?: string

  constructor(userId: string, options?: { suspendedAt?: Date; reason?: string }) {
    super(`User ${userId} is suspended${options?.reason ? `: ${options.reason}` : ''}`)
    this.userId = userId
    this.suspendedAt = options?.suspendedAt
    this.reason = options?.reason
  }
}

/**
 * User Deleted Error
 *
 * Thrown when attempting to access a deleted user.
 */
export class UserDeletedError extends DomainError {
  readonly code = UserErrorCodes.USER_DELETED
  readonly userId: string
  readonly deletedAt?: Date

  constructor(userId: string, deletedAt?: Date) {
    super(`User ${userId} has been deleted`)
    this.userId = userId
    this.deletedAt = deletedAt
  }
}
