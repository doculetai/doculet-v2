/**
 * Login Attempt Repository
 *
 * Manages login attempt records for security monitoring.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'

const LOGIN_ATTEMPTS_TABLE = 'login_attempts'

/**
 * Login attempt data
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
 * Login attempt entity
 */
export interface LoginAttemptEntity {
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
 * Login attempt repository interface
 */
export interface ILoginAttemptRepository {
  record(data: LoginAttemptData): Promise<Result<LoginAttemptEntity, DatabaseError>>
  getRecentByEmail(email: string, limit?: number): Promise<LoginAttemptEntity[]>
  getRecentByIp(ip: string, limit?: number): Promise<LoginAttemptEntity[]>
  countFailedByEmail(email: string, sinceMinutes?: number): Promise<number>
  countFailedByIp(ip: string, sinceMinutes?: number): Promise<number>
  getByUserId(userId: string, limit?: number): Promise<LoginAttemptEntity[]>
  getRecentAttempts(email: string, since: Date): Promise<LoginAttemptEntity[]>
  getFailedCount(email: string, since: Date): Promise<number>
  clearAttempts(email: string): Promise<Result<void, DatabaseError>>
}

/**
 * Login attempt repository implementation
 */
export class LoginAttemptRepository implements ILoginAttemptRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Record a login attempt
   */
  async record(data: LoginAttemptData): Promise<Result<LoginAttemptEntity, DatabaseError>> {
    try {
      const { data: result, error } = await this.client
        .from(LOGIN_ATTEMPTS_TABLE)
        .insert({
          user_id: data.userId ?? null,
          email: data.email.toLowerCase().trim(),
          ip_address: data.ipAddress,
          user_agent: data.userAgent ?? null,
          success: data.success,
          failure_reason: data.failureReason ?? null,
          device_fingerprint: data.deviceFingerprint ?? null,
          city: data.city ?? null,
          country: data.country ?? null,
        })
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to record login attempt: ${error.message}`, error))
      }

      return Result.ok(this.mapToEntity(result))
    } catch (error) {
      console.error('[LoginAttemptRepository] record error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to record login attempt',
          error
        )
      )
    }
  }

  /**
   * Get recent login attempts by email
   */
  async getRecentByEmail(email: string, limit: number = 10): Promise<LoginAttemptEntity[]> {
    const { data, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('[LoginAttemptRepository] getRecentByEmail error:', error)
      return []
    }

    return (data ?? []).map(this.mapToEntity)
  }

  /**
   * Get recent login attempts by IP
   */
  async getRecentByIp(ip: string, limit: number = 10): Promise<LoginAttemptEntity[]> {
    const { data, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*')
      .eq('ip_address', ip)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('[LoginAttemptRepository] getRecentByIp error:', error)
      return []
    }

    return (data ?? []).map(this.mapToEntity)
  }

  /**
   * Count failed login attempts by email
   */
  async countFailedByEmail(email: string, sinceMinutes: number = 15): Promise<number> {
    const since = new Date(Date.now() - sinceMinutes * 60 * 1000).toISOString()

    const { count, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('email', email.toLowerCase().trim())
      .eq('success', false)
      .gte('created_at', since)

    if (error) {
      console.error('[LoginAttemptRepository] countFailedByEmail error:', error)
      return 0
    }

    return count ?? 0
  }

  /**
   * Count failed login attempts by IP
   */
  async countFailedByIp(ip: string, sinceMinutes: number = 15): Promise<number> {
    const since = new Date(Date.now() - sinceMinutes * 60 * 1000).toISOString()

    const { count, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('ip_address', ip)
      .eq('success', false)
      .gte('created_at', since)

    if (error) {
      console.error('[LoginAttemptRepository] countFailedByIp error:', error)
      return 0
    }

    return count ?? 0
  }

  /**
   * Get login attempts by user ID
   */
  async getByUserId(userId: string, limit: number = 50): Promise<LoginAttemptEntity[]> {
    const { data, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) {
      console.error('[LoginAttemptRepository] getByUserId error:', error)
      return []
    }

    return (data ?? []).map(this.mapToEntity)
  }

  /**
   * Get recent login attempts by email since a specific date
   */
  async getRecentAttempts(email: string, since: Date): Promise<LoginAttemptEntity[]> {
    const { data, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .gte('created_at', since.toISOString())
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[LoginAttemptRepository] getRecentAttempts error:', error)
      return []
    }

    return (data ?? []).map(this.mapToEntity)
  }

  /**
   * Get failed count by email since a specific date
   */
  async getFailedCount(email: string, since: Date): Promise<number> {
    const { count, error } = await this.client
      .from(LOGIN_ATTEMPTS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('email', email.toLowerCase().trim())
      .eq('success', false)
      .gte('created_at', since.toISOString())

    if (error) {
      console.error('[LoginAttemptRepository] getFailedCount error:', error)
      return 0
    }

    return count ?? 0
  }

  /**
   * Clear all login attempts for an email
   */
  async clearAttempts(email: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(LOGIN_ATTEMPTS_TABLE)
        .delete()
        .eq('email', email.toLowerCase().trim())

      if (error) {
        return Result.fail(new DatabaseError(`Failed to clear login attempts: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[LoginAttemptRepository] clearAttempts error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to clear login attempts',
          error
        )
      )
    }
  }

  /**
   * Map database row to entity
   */
  private mapToEntity(row: Record<string, unknown>): LoginAttemptEntity {
    return {
      id: row.id as string,
      userId: row.user_id as string | null,
      email: row.email as string,
      ipAddress: row.ip_address as string,
      userAgent: row.user_agent as string | null,
      success: row.success as boolean,
      failureReason: row.failure_reason as string | null,
      deviceFingerprint: row.device_fingerprint as string | null,
      city: row.city as string | null,
      country: row.country as string | null,
      createdAt: new Date(row.created_at as string),
    }
  }
}

/**
 * Create a login attempt repository instance
 */
export function createLoginAttemptRepository(client: SupabaseClient): LoginAttemptRepository {
  return new LoginAttemptRepository(client)
}
