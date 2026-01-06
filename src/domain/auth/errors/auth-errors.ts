/**
 * Auth Domain Errors
 *
 * Typed error classes for authentication-related errors.
 */

import { DomainError } from '@/domain/shared/types/result'
import { ErrorCodes } from '@/domain/shared/errors/domain-errors'

/**
 * Auth-specific error codes
 */
export const AuthErrorCodes = {
  ...ErrorCodes,
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOTP_REQUIRED: 'TOTP_REQUIRED',
  INVALID_TOTP: 'INVALID_TOTP',
  TOTP_ALREADY_ENABLED: 'TOTP_ALREADY_ENABLED',
  TOTP_NOT_ENABLED: 'TOTP_NOT_ENABLED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  INVALID_SESSION: 'INVALID_SESSION',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  MAGIC_LINK_EXPIRED: 'MAGIC_LINK_EXPIRED',
  MAGIC_LINK_USED: 'MAGIC_LINK_USED',
  INVALID_MAGIC_LINK: 'INVALID_MAGIC_LINK',
  PASSWORD_RESET_EXPIRED: 'PASSWORD_RESET_EXPIRED',
  INVALID_PASSWORD_RESET_TOKEN: 'INVALID_PASSWORD_RESET_TOKEN',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  DEVICE_NOT_TRUSTED: 'DEVICE_NOT_TRUSTED',
} as const

export type AuthErrorCode = (typeof AuthErrorCodes)[keyof typeof AuthErrorCodes]

/**
 * Invalid credentials error
 */
export class InvalidCredentialsError extends DomainError {
  readonly code = AuthErrorCodes.INVALID_CREDENTIALS

  constructor(message = 'Invalid email or password') {
    super(message)
  }
}

/**
 * TOTP required error - user needs to enter 2FA code
 */
export class TotpRequiredError extends DomainError {
  readonly code = AuthErrorCodes.TOTP_REQUIRED
  readonly sessionToken: string

  constructor(sessionToken: string) {
    super('Two-factor authentication code required')
    this.sessionToken = sessionToken
  }
}

/**
 * Invalid TOTP code error
 */
export class InvalidTotpError extends DomainError {
  readonly code = AuthErrorCodes.INVALID_TOTP
  readonly remainingAttempts?: number

  constructor(remainingAttempts?: number) {
    super('Invalid two-factor authentication code')
    this.remainingAttempts = remainingAttempts
  }
}

/**
 * TOTP already enabled error
 */
export class TotpAlreadyEnabledError extends DomainError {
  readonly code = AuthErrorCodes.TOTP_ALREADY_ENABLED

  constructor() {
    super('Two-factor authentication is already enabled')
  }
}

/**
 * TOTP not enabled error
 */
export class TotpNotEnabledError extends DomainError {
  readonly code = AuthErrorCodes.TOTP_NOT_ENABLED

  constructor() {
    super('Two-factor authentication is not enabled')
  }
}

/**
 * Session expired error
 */
export class SessionExpiredError extends DomainError {
  readonly code = AuthErrorCodes.SESSION_EXPIRED

  constructor() {
    super('Your session has expired. Please log in again.')
  }
}

/**
 * Session not found error
 */
export class SessionNotFoundError extends DomainError {
  readonly code = AuthErrorCodes.SESSION_NOT_FOUND

  constructor() {
    super('Session not found')
  }
}

/**
 * Invalid session error - session creation validation failed
 */
export class InvalidSessionError extends DomainError {
  readonly code = AuthErrorCodes.INVALID_SESSION
  readonly field?: string

  constructor(message: string, field?: string) {
    super(message)
    this.field = field
  }
}

/**
 * Account locked error
 */
export class AccountLockedError extends DomainError {
  readonly code = AuthErrorCodes.ACCOUNT_LOCKED
  readonly lockedUntil?: Date
  readonly reason?: string

  constructor(lockedUntil?: Date, reason?: string) {
    const message = lockedUntil
      ? 'Account is temporarily locked. Please try again later.'
      : 'Account is locked'
    super(message)
    this.lockedUntil = lockedUntil
    this.reason = reason
  }
}

/**
 * Magic link expired error
 */
export class MagicLinkExpiredError extends DomainError {
  readonly code = AuthErrorCodes.MAGIC_LINK_EXPIRED

  constructor() {
    super('Magic link has expired. Please request a new one.')
  }
}

/**
 * Magic link already used error
 */
export class MagicLinkUsedError extends DomainError {
  readonly code = AuthErrorCodes.MAGIC_LINK_USED

  constructor() {
    super('Magic link has already been used')
  }
}

/**
 * Invalid magic link error
 */
export class InvalidMagicLinkError extends DomainError {
  readonly code = AuthErrorCodes.INVALID_MAGIC_LINK

  constructor() {
    super('Invalid magic link')
  }
}

/**
 * Password reset token expired error
 */
export class PasswordResetExpiredError extends DomainError {
  readonly code = AuthErrorCodes.PASSWORD_RESET_EXPIRED

  constructor() {
    super('Password reset link has expired. Please request a new one.')
  }
}

/**
 * Invalid password reset token error
 */
export class InvalidPasswordResetTokenError extends DomainError {
  readonly code = AuthErrorCodes.INVALID_PASSWORD_RESET_TOKEN

  constructor() {
    super('Invalid password reset token')
  }
}

/**
 * Too many attempts error (rate limiting)
 */
export class TooManyAttemptsError extends DomainError {
  readonly code = AuthErrorCodes.TOO_MANY_ATTEMPTS
  readonly retryAfter?: Date

  constructor(retryAfter?: Date) {
    const message = retryAfter
      ? 'Too many attempts. Please try again later.'
      : 'Too many attempts. Please try again later.'
    super(message)
    this.retryAfter = retryAfter
  }
}

/**
 * Device not trusted error
 */
export class DeviceNotTrustedError extends DomainError {
  readonly code = AuthErrorCodes.DEVICE_NOT_TRUSTED

  constructor() {
    super('This device is not recognized. Additional verification required.')
  }
}

// ============================================================================
// Session Repository Errors
// ============================================================================

/**
 * Session Persistence Error
 *
 * Thrown when a session save, update, or delete operation fails.
 */
export class SessionPersistenceError extends DomainError {
  readonly code = 'SESSION_PERSISTENCE_ERROR'
  readonly operation: 'save' | 'delete' | 'deleteAll' | 'query'
  readonly sessionId?: string
  readonly userId?: string
  readonly cause?: unknown

  constructor(
    operation: 'save' | 'delete' | 'deleteAll' | 'query',
    message: string,
    options?: { sessionId?: string; userId?: string; cause?: unknown }
  ) {
    super(`Session ${operation} failed: ${message}`)
    this.operation = operation
    this.sessionId = options?.sessionId
    this.userId = options?.userId
    this.cause = options?.cause
  }
}

/**
 * Session Validation Error
 *
 * Thrown when session data fails domain validation.
 */
export class SessionValidationError extends DomainError {
  readonly code = 'SESSION_VALIDATION_ERROR'
  readonly field?: string
  readonly value?: unknown

  constructor(message: string, options?: { field?: string; value?: unknown }) {
    super(message)
    this.field = options?.field
    this.value = options?.value
  }
}

/**
 * Session Revoked Error
 *
 * Thrown when attempting to use a revoked session.
 */
export class SessionRevokedError extends DomainError {
  readonly code = 'SESSION_REVOKED'
  readonly sessionId: string
  readonly revokedAt?: Date

  constructor(sessionId: string, revokedAt?: Date) {
    super(`Session ${sessionId} has been revoked`)
    this.sessionId = sessionId
    this.revokedAt = revokedAt
  }
}

/**
 * Session Limit Exceeded Error
 *
 * Thrown when user has too many active sessions.
 */
export class SessionLimitExceededError extends DomainError {
  readonly code = 'SESSION_LIMIT_EXCEEDED'
  readonly userId: string
  readonly maxSessions: number
  readonly currentSessions: number

  constructor(userId: string, maxSessions: number, currentSessions: number) {
    super(
      `Session limit exceeded for user ${userId}: max ${maxSessions}, current ${currentSessions}`
    )
    this.userId = userId
    this.maxSessions = maxSessions
    this.currentSessions = currentSessions
  }
}
