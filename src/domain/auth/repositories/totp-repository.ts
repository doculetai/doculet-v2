/**
 * TOTP Repository Interface
 *
 * Domain interface for managing TOTP (Time-based One-Time Password) secrets.
 * This interface defines the contract for two-factor authentication storage.
 */

import type { Result } from '@/domain/shared/types'
import type { DatabaseError } from '@/domain/shared/errors'

/**
 * TOTP Secret Record (persistence representation)
 *
 * Represents the encrypted TOTP secret and associated data in storage.
 */
export interface TotpSecretRecord {
  readonly id: string
  readonly userId: string
  readonly secretEncrypted: string
  readonly backupCodesEncrypted: string | null
  readonly enabledAt: Date
  readonly lastUsedAt: Date | null
  readonly createdAt: Date
}

/**
 * TOTP Repository Interface
 *
 * Manages TOTP secrets for two-factor authentication.
 */
export interface ITotpRepository {
  /**
   * Find TOTP secret by user ID
   */
  findByUserId(userId: string): Promise<TotpSecretRecord | null>

  /**
   * Save a TOTP secret for a user
   */
  save(
    userId: string,
    secretEncrypted: string,
    backupCodesEncrypted?: string
  ): Promise<Result<TotpSecretRecord, DatabaseError>>

  /**
   * Update the last used timestamp
   */
  updateLastUsed(userId: string): Promise<Result<void, DatabaseError>>

  /**
   * Update backup codes
   */
  updateBackupCodes(
    userId: string,
    backupCodesEncrypted: string
  ): Promise<Result<void, DatabaseError>>

  /**
   * Delete TOTP secret (disable 2FA)
   */
  delete(userId: string): Promise<Result<void, DatabaseError>>

  /**
   * Check if user has TOTP enabled
   */
  exists(userId: string): Promise<boolean>
}
