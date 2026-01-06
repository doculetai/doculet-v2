/**
 * TOTP Repository
 *
 * Manages TOTP secrets for two-factor authentication.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import { DatabaseError } from '@/domain/shared/errors'

const TOTP_SECRETS_TABLE = 'totp_secrets'

/**
 * TOTP secret entity
 */
export interface TotpSecretEntity {
  readonly id: string
  readonly userId: string
  readonly secretEncrypted: string
  readonly backupCodesEncrypted: string | null
  readonly enabledAt: Date
  readonly lastUsedAt: Date | null
  readonly createdAt: Date
}

/**
 * TOTP repository interface
 */
export interface ITotpRepository {
  findByUserId(userId: string): Promise<TotpSecretEntity | null>
  save(userId: string, secretEncrypted: string, backupCodesEncrypted?: string): Promise<Result<TotpSecretEntity, DatabaseError>>
  updateLastUsed(userId: string): Promise<Result<void, DatabaseError>>
  updateBackupCodes(userId: string, backupCodesEncrypted: string): Promise<Result<void, DatabaseError>>
  delete(userId: string): Promise<Result<void, DatabaseError>>
  exists(userId: string): Promise<boolean>
}

/**
 * TOTP repository implementation
 */
export class TotpRepository implements ITotpRepository {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  /**
   * Find TOTP secret by user ID
   */
  async findByUserId(userId: string): Promise<TotpSecretEntity | null> {
    const { data, error } = await this.client
      .from(TOTP_SECRETS_TABLE)
      .select('*')
      .eq('user_id', userId)
      .single()

    if (error || !data) {
      if (error && error.code !== 'PGRST116') {
        console.error('[TotpRepository] findByUserId error:', error)
      }
      return null
    }

    return this.mapToEntity(data)
  }

  /**
   * Save a TOTP secret
   */
  async save(
    userId: string,
    secretEncrypted: string,
    backupCodesEncrypted?: string
  ): Promise<Result<TotpSecretEntity, DatabaseError>> {
    try {
      // Check if secret already exists
      const existing = await this.findByUserId(userId)

      if (existing) {
        // Update existing
        const { data, error } = await this.client
          .from(TOTP_SECRETS_TABLE)
          .update({
            secret_encrypted: secretEncrypted,
            backup_codes_encrypted: backupCodesEncrypted ?? null,
            enabled_at: new Date().toISOString(),
          })
          .eq('user_id', userId)
          .select()
          .single()

        if (error) {
          return Result.fail(new DatabaseError(`Failed to update TOTP secret: ${error.message}`, error))
        }

        return Result.ok(this.mapToEntity(data))
      }

      // Insert new
      const { data, error } = await this.client
        .from(TOTP_SECRETS_TABLE)
        .insert({
          user_id: userId,
          secret_encrypted: secretEncrypted,
          backup_codes_encrypted: backupCodesEncrypted ?? null,
        })
        .select()
        .single()

      if (error) {
        return Result.fail(new DatabaseError(`Failed to save TOTP secret: ${error.message}`, error))
      }

      return Result.ok(this.mapToEntity(data))
    } catch (error) {
      console.error('[TotpRepository] save error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to save TOTP secret',
          error
        )
      )
    }
  }

  /**
   * Update last used timestamp
   */
  async updateLastUsed(userId: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(TOTP_SECRETS_TABLE)
        .update({ last_used_at: new Date().toISOString() })
        .eq('user_id', userId)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to update last used: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[TotpRepository] updateLastUsed error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to update last used',
          error
        )
      )
    }
  }

  /**
   * Update backup codes
   */
  async updateBackupCodes(
    userId: string,
    backupCodesEncrypted: string
  ): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(TOTP_SECRETS_TABLE)
        .update({ backup_codes_encrypted: backupCodesEncrypted })
        .eq('user_id', userId)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to update backup codes: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[TotpRepository] updateBackupCodes error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to update backup codes',
          error
        )
      )
    }
  }

  /**
   * Delete TOTP secret (disable 2FA)
   */
  async delete(userId: string): Promise<Result<void, DatabaseError>> {
    try {
      const { error } = await this.client
        .from(TOTP_SECRETS_TABLE)
        .delete()
        .eq('user_id', userId)

      if (error) {
        return Result.fail(new DatabaseError(`Failed to delete TOTP secret: ${error.message}`, error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[TotpRepository] delete error:', error)
      return Result.fail(
        new DatabaseError(
          error instanceof Error ? error.message : 'Failed to delete TOTP secret',
          error
        )
      )
    }
  }

  /**
   * Check if user has TOTP enabled
   */
  async exists(userId: string): Promise<boolean> {
    const { count, error } = await this.client
      .from(TOTP_SECRETS_TABLE)
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)

    if (error) {
      console.error('[TotpRepository] exists error:', error)
      return false
    }

    return (count ?? 0) > 0
  }

  /**
   * Map database row to entity
   */
  private mapToEntity(row: Record<string, unknown>): TotpSecretEntity {
    return {
      id: row.id as string,
      userId: row.user_id as string,
      secretEncrypted: row.secret_encrypted as string,
      backupCodesEncrypted: row.backup_codes_encrypted as string | null,
      enabledAt: new Date(row.enabled_at as string),
      lastUsedAt: row.last_used_at ? new Date(row.last_used_at as string) : null,
      createdAt: new Date(row.created_at as string),
    }
  }
}

/**
 * Create a TOTP repository instance
 */
export function createTotpRepository(client: SupabaseClient): TotpRepository {
  return new TotpRepository(client)
}
