/**
 * Session Repository Interface
 *
 * Defines the contract for session persistence.
 * Implementation is in the infrastructure layer.
 */

import { AsyncResult } from '@/domain/shared/types/result'
import { AuthSession } from '../aggregates/auth-session'
import { DatabaseError } from '@/domain/shared/errors/domain-errors'

/**
 * Session repository interface
 */
export interface ISessionRepository {
  /**
   * Find a session by ID
   */
  findById(sessionId: string): AsyncResult<AuthSession | null, DatabaseError>

  /**
   * Find a session by token
   */
  findByToken(token: string): AsyncResult<AuthSession | null, DatabaseError>

  /**
   * Get all active sessions for a user
   */
  findActiveByUserId(userId: string): AsyncResult<AuthSession[], DatabaseError>

  /**
   * Get session count for a user
   */
  countActiveByUserId(userId: string): AsyncResult<number, DatabaseError>

  /**
   * Save a session (create or update)
   */
  save(session: AuthSession): AsyncResult<void, DatabaseError>

  /**
   * Delete a session
   */
  delete(sessionId: string): AsyncResult<void, DatabaseError>

  /**
   * Delete all sessions for a user
   */
  deleteAllByUserId(userId: string): AsyncResult<number, DatabaseError>

  /**
   * Delete expired sessions
   */
  deleteExpired(): AsyncResult<number, DatabaseError>
}
