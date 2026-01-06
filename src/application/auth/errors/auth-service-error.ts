/**
 * Auth Service Error
 *
 * A DomainError subclass for wrapping external auth service errors.
 * Used for proper error typing in Result<T, E> where E extends DomainError.
 */

import { DomainError } from '@/domain/shared/types'

/**
 * Error from auth-related external services (Supabase Auth, etc.)
 */
export class AuthServiceError extends DomainError {
  readonly code = 'AUTH_SERVICE_ERROR'
  readonly originalError?: Error

  constructor(message: string, originalError?: Error) {
    super(message)
    this.name = 'AuthServiceError'
    this.originalError = originalError
  }

  /**
   * Create from an external Error
   */
  static fromError(error: Error): AuthServiceError {
    return new AuthServiceError(error.message, error)
  }

  /**
   * Create from a message
   */
  static withMessage(message: string): AuthServiceError {
    return new AuthServiceError(message)
  }
}
