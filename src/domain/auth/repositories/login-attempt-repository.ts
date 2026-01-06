/**
 * Login Attempt Repository Interface
 *
 * Domain interface for managing login attempt records.
 * Used for security monitoring and rate limiting.
 */

import type { Result } from '@/domain/shared/types'
import type { DatabaseError } from '@/domain/shared/errors'

/**
 * Login Attempt Data for recording
 */
export interface LoginAttemptData {
  readonly userId?: string
  readonly email: string
  readonly ipAddress: string
  readonly userAgent?: string
  readonly success: boolean
  readonly failureReason?: string
  readonly deviceFingerprint?: string
  readonly city?: string
  readonly country?: string
}

/**
 * Login Attempt Record (persistence representation)
 */
export interface LoginAttemptRecord {
  readonly id: string
  readonly userId: string | null
  readonly email: string
  readonly ipAddress: string
  readonly userAgent: string | null
  readonly success: boolean
  readonly failureReason: string | null
  readonly deviceFingerprint: string | null
  readonly city: string | null
  readonly country: string | null
  readonly createdAt: Date
}

/**
 * Login Attempt Repository Interface
 *
 * Manages login attempt records for security monitoring.
 */
export interface ILoginAttemptRepository {
  /**
   * Record a login attempt
   */
  record(data: LoginAttemptData): Promise<Result<LoginAttemptRecord, DatabaseError>>

  /**
   * Get recent login attempts by email
   */
  getRecentByEmail(email: string, limit?: number): Promise<LoginAttemptRecord[]>

  /**
   * Get recent login attempts by IP address
   */
  getRecentByIp(ip: string, limit?: number): Promise<LoginAttemptRecord[]>

  /**
   * Count failed login attempts by email within a time window
   */
  countFailedByEmail(email: string, sinceMinutes?: number): Promise<number>

  /**
   * Count failed login attempts by IP within a time window
   */
  countFailedByIp(ip: string, sinceMinutes?: number): Promise<number>

  /**
   * Get login attempts by user ID
   */
  getByUserId(userId: string, limit?: number): Promise<LoginAttemptRecord[]>

  /**
   * Get recent login attempts since a specific date
   */
  getRecentAttempts(email: string, since: Date): Promise<LoginAttemptRecord[]>

  /**
   * Get failed attempt count since a specific date
   */
  getFailedCount(email: string, since: Date): Promise<number>

  /**
   * Clear all login attempts for an email
   */
  clearAttempts(email: string): Promise<Result<void, DatabaseError>>
}
