/**
 * Session Repository
 *
 * Manages user sessions in the database.
 * Tracks device info, IP, user agent for security monitoring.
 */

import { Result } from '@/domain/shared/types'
import type { SupabaseClient } from '@supabase/supabase-js'
import { DatabaseError } from '@/domain/shared/errors'
import type { SessionEntity } from './types'

const AUTH_SESSIONS_TABLE = 'auth_sessions'

/**
 * Session creation data
 */
export interface CreateSessionData {
  readonly userId: string
  readonly tokenHash: string
  readonly deviceFingerprint?: string
  readonly ipAddress?: string
  readonly userAgent?: string
  readonly city?: string
  readonly country?: string
  readonly expiresAt: Date
}

/**
 * Session update data
 */
export interface UpdateSessionData {
  readonly lastActivityAt?: Date
  readonly ipAddress?: string
  readonly city?: string
  readonly country?: string
}

/**
 * Session filter options
 */
export interface SessionFilterOptions {
  readonly isActive?: boolean
  readonly createdAfter?: Date
  readonly createdBefore?: Date
}

/**
 * Session repository interface
 */
export interface ISessionRepository {
  findById(id: string): Promise<SessionEntity | null>
  findByTokenHash(tokenHash: string): Promise<SessionEntity | null>
  findByUserId(userId: string, options?: SessionFilterOptions): Promise<SessionEntity[]>
  create(data: CreateSessionData): Promise<Result<SessionEntity, DatabaseError>>
  update(id: string, data: UpdateSessionData): Promise<Result<void, DatabaseError>>
  revoke(id: string): Promise<Result<void, DatabaseError>>
  revokeAllForUser(userId: string, exceptId?: string): Promise<Result<number, DatabaseError>>
  revokeExpired(): Promise<Result<number, DatabaseError>>
  countActiveByUser(userId: string): Promise<number>
}

/**
 * Session repository implementation
 */
export class SessionRepository implements ISessionRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Find session by ID
   */
  async findById(id: string): Promise<SessionEntity | null> {
    const { data, error } = await this.client
      .from(AUTH_SESSIONS_TABLE)
      .select('*')
      .eq('id', id)
      .single()

    if (error || !data) {
      return null
    }

    return this.mapToEntity(data)
  }

  /**
   * Find session by token hash
   */
  async findByTokenHash(tokenHash: string): Promise<SessionEntity | null> {
    const { data, error } = await this.client
      .from(AUTH_SESSIONS_TABLE)
      .select('*')
      .eq('token_hash', tokenHash)
      .eq('is_active', true)
      .single()

    if (error || !data) {
      return null
    }

    return this.mapToEntity(data)
  }

  /**
   * Find all sessions for a user
   */
  async findByUserId(
    userId: string,
    options?: SessionFilterOptions
  ): Promise<SessionEntity[]> {
    let query = this.client
      .from(AUTH_SESSIONS_TABLE)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (options?.isActive !== undefined) {
      query = query.eq('is_active', options.isActive)
    }

    if (options?.createdAfter) {
      query = query.gte('created_at', options.createdAfter.toISOString())
    }

    if (options?.createdBefore) {
      query = query.lte('created_at', options.createdBefore.toISOString())
    }

    const { data, error } = await query

    if (error) {
      console.error('[SessionRepository] findByUserId error:', error)
      return []
    }

    return (data ?? []).map(this.mapToEntity)
  }

  /**
   * Create a new session
   */
  async create(data: CreateSessionData): Promise<Result<SessionEntity, DatabaseError>> {
    try {
      const { data: result, error } = await this.client
        .from(AUTH_SESSIONS_TABLE)
        .insert({
          user_id: data.userId,
          token_hash: data.tokenHash,
          device_fingerprint: data.deviceFingerprint ?? null,
          ip_address: data.ipAddress ?? null,
          user_agent: data.userAgent ?? null,
          city: data.city ?? null,
          country: data.country ?? null,
          is_active: true,
          last_activity_at: new Date().toISOString(),
          expires_at: data.expiresAt.toISOString(),
        })
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to create session: ${error.message}`, error))
      }

      return Result.ok(this.mapToEntity(result))
    } catch (error) {
      console.error('[SessionRepository] create error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to create session',
          error
        )
      )
    }
  }

  /**
   * Update a session
   */
  async update(id: string, data: UpdateSessionData): Promise<Result<void, DatabaseError>> {
    try {
      const updateData: Record<string, unknown> = {}

      if (data.lastActivityAt) {
        updateData.last_activity_at = data.lastActivityAt.toISOString()
      }

      if (data.ipAddress !== undefined) {
        updateData.ip_address = data.ipAddress
      }

      if (data.city !== undefined) {
        updateData.city = data.city
      }

      if (data.country !== undefined) {
        updateData.country = data.country
      }

      if (Object.keys(updateData).length === 0) {
        return Result.ok(undefined)
      }

      const { error } = await this.client
        .from(AUTH_SESSIONS_TABLE)
        .update(updateData)
        .eq('id', id)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to update session: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SessionRepository] update error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to update session',
          error
        )
      )
    }
  }

  /**
   * Revoke (deactivate) a session
   */
  async revoke(id: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(AUTH_SESSIONS_TABLE)
        .update({ is_active: false })
        .eq('id', id)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to revoke session: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SessionRepository] revoke error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to revoke session',
          error
        )
      )
    }
  }

  /**
   * Revoke all sessions for a user, optionally except one
   */
  async revokeAllForUser(
    userId: string,
    exceptId?: string
  ): Promise<Result<number, DatabaseError>> {
    try {
      let query = this.client
        .from(AUTH_SESSIONS_TABLE)
        .update({ is_active: false })
        .eq('user_id', userId)
        .eq('is_active', true)

      if (exceptId) {
        query = query.neq('id', exceptId)
      }

      const { data, error } = await query.select('id')

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to revoke sessions: ${error.message}`, error)
        )
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[SessionRepository] revokeAllForUser error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to revoke sessions',
          error
        )
      )
    }
  }

  /**
   * Revoke all expired sessions
   */
  async revokeExpired(): Promise<Result<number, DatabaseError>> {
    try {
      const now = new Date().toISOString()

      const { data, error } = await this.client
        .from(AUTH_SESSIONS_TABLE)
        .update({ is_active: false })
        .eq('is_active', true)
        .lt('expires_at', now)
        .select('id')

      if (error) {
        return Result.fail(
          new DatabaseError(`Failed to revoke expired sessions: ${error.message}`, error)
        )
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[SessionRepository] revokeExpired error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to revoke expired sessions',
          error
        )
      )
    }
  }

  /**
   * Count active sessions for a user
   */
  async countActiveByUser(userId: string): Promise<number> {
    const { count, error } = await this.client
      .from(AUTH_SESSIONS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_active', true)

    if (error) {
      console.error('[SessionRepository] countActiveByUser error:', error)
      return 0
    }

    return count ?? 0
  }

  /**
   * Map database row to entity
   */
  private mapToEntity(row: Record<string, unknown>): SessionEntity {
    return {
      id: row.id as string,
      userId: row.user_id as string,
      tokenHash: row.token_hash as string,
      deviceFingerprint: row.device_fingerprint as string | null,
      ipAddress: row.ip_address as string | null,
      userAgent: row.user_agent as string | null,
      city: row.city as string | null,
      country: row.country as string | null,
      isActive: row.is_active as boolean,
      lastActivityAt: new Date(row.last_activity_at as string),
      expiresAt: new Date(row.expires_at as string),
      createdAt: new Date(row.created_at as string),
    }
  }
}

/**
 * Create a session repository instance
 */
export function createSessionRepository(client: SupabaseClient): SessionRepository {
  return new SessionRepository(client)
}
