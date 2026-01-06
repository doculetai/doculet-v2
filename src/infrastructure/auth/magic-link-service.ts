/**
 * Magic Link Service
 *
 * Handles magic link token generation and validation for passwordless authentication.
 * Tokens are stored with hashes for security and have a 15-minute expiry.
 */

import { Result } from '@/domain/shared/types'
import { TokenError, TokenErrorCodes, type MagicLinkEntity } from './types'
import type { SupabaseClient } from '@supabase/supabase-js'

const TOKEN_LENGTH = 64
const TOKEN_EXPIRY_MINUTES = 15
const MAGIC_LINKS_TABLE = 'magic_links'

/**
 * Magic link token data
 */
export interface MagicLinkTokenData {
  readonly token: string
  readonly tokenHash: string
  readonly email: string
  readonly userId: string | null
  readonly expiresAt: Date
}

/**
 * Magic link validation result
 */
export interface MagicLinkValidationResult {
  readonly email: string
  readonly userId: string | null
}

/**
 * Magic link service interface
 */
export interface IMagicLinkService {
  generateToken(email: string, userId?: string): Promise<Result<MagicLinkTokenData, TokenError>>
  validateToken(token: string): Promise<Result<MagicLinkValidationResult, TokenError>>
  revokeToken(token: string): Promise<Result<void, TokenError>>
  revokeAllForEmail(email: string): Promise<Result<number, TokenError>>
  cleanupExpiredTokens(): Promise<Result<number, TokenError>>
}

/**
 * Magic link service implementation
 */
export class MagicLinkService implements IMagicLinkService {
  private readonly client: SupabaseClient
  private readonly tokenExpiryMinutes: number

  constructor(client: SupabaseClient, tokenExpiryMinutes: number = TOKEN_EXPIRY_MINUTES) {
    this.client = client
    this.tokenExpiryMinutes = tokenExpiryMinutes
  }

  /**
   * Generate a new magic link token
   */
  async generateToken(
    email: string,
    userId?: string
  ): Promise<Result<MagicLinkTokenData, TokenError>> {
    try {
      const normalizedEmail = email.toLowerCase().trim()

      // Revoke any existing tokens for this email
      await this.revokeAllForEmail(normalizedEmail)

      // Generate secure token
      const token = this.generateSecureToken()
      const tokenHash = await this.hashToken(token)

      // Calculate expiry
      const expiresAt = new Date(Date.now() + this.tokenExpiryMinutes * 60 * 1000)

      // Store in database
      const { error } = await this.client.from(MAGIC_LINKS_TABLE).insert({
        token_hash: tokenHash,
        email: normalizedEmail,
        user_id: userId ?? null,
        expires_at: expiresAt.toISOString(),
      })

      if (error) {
        console.error('[MagicLinkService] Failed to store token:', error)
        return Result.fail(
          new TokenError('Failed to generate magic link', TokenErrorCodes.GENERATION_FAILED)
        )
      }

      return Result.ok({
        token,
        tokenHash,
        email: normalizedEmail,
        userId: userId ?? null,
        expiresAt,
      })
    } catch (error) {
      console.error('[MagicLinkService] generateToken error:', error)
      return Result.fail(
        new TokenError(
          error instanceof Error ? error.message : 'Failed to generate magic link',
          TokenErrorCodes.GENERATION_FAILED
        )
      )
    }
  }

  /**
   * Validate a magic link token
   */
  async validateToken(token: string): Promise<Result<MagicLinkValidationResult, TokenError>> {
    try {
      const tokenHash = await this.hashToken(token)

      // Find the token
      const { data, error } = await this.client
        .from(MAGIC_LINKS_TABLE)
        .select('*')
        .eq('token_hash', tokenHash)
        .single()

      if (error || !data) {
        return Result.fail(
          new TokenError('Invalid or expired magic link', TokenErrorCodes.TOKEN_NOT_FOUND)
        )
      }

      const magicLink = data as MagicLinkEntity

      // Check if already used
      if (magicLink.usedAt) {
        return Result.fail(
          new TokenError('Magic link has already been used', TokenErrorCodes.TOKEN_ALREADY_USED)
        )
      }

      // Check expiry
      if (new Date() > new Date(magicLink.expiresAt)) {
        return Result.fail(
          new TokenError('Magic link has expired', TokenErrorCodes.TOKEN_EXPIRED)
        )
      }

      // Mark as used
      const { error: updateError } = await this.client
        .from(MAGIC_LINKS_TABLE)
        .update({ used_at: new Date().toISOString() })
        .eq('token_hash', tokenHash)

      if (updateError) {
        console.error('[MagicLinkService] Failed to mark token as used:', updateError)
      }

      return Result.ok({
        email: magicLink.email,
        userId: magicLink.userId,
      })
    } catch (error) {
      console.error('[MagicLinkService] validateToken error:', error)
      return Result.fail(
        new TokenError(
          error instanceof Error ? error.message : 'Failed to validate magic link',
          TokenErrorCodes.TOKEN_INVALID
        )
      )
    }
  }

  /**
   * Revoke a specific token
   */
  async revokeToken(token: string): Promise<Result<void, TokenError>> {
    try {
      const tokenHash = await this.hashToken(token)

      const { error } = await this.client
        .from(MAGIC_LINKS_TABLE)
        .delete()
        .eq('token_hash', tokenHash)

      if (error) {
        console.error('[MagicLinkService] Failed to revoke token:', error)
        return Result.fail(
          new TokenError('Failed to revoke magic link', TokenErrorCodes.TOKEN_INVALID)
        )
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[MagicLinkService] revokeToken error:', error)
      return Result.fail(
        new TokenError(
          error instanceof Error ? error.message : 'Failed to revoke magic link',
          TokenErrorCodes.TOKEN_INVALID
        )
      )
    }
  }

  /**
   * Revoke all tokens for an email
   */
  async revokeAllForEmail(email: string): Promise<Result<number, TokenError>> {
    try {
      const normalizedEmail = email.toLowerCase().trim()

      const { data, error } = await this.client
        .from(MAGIC_LINKS_TABLE)
        .delete()
        .eq('email', normalizedEmail)
        .select('id')

      if (error) {
        console.error('[MagicLinkService] Failed to revoke tokens:', error)
        return Result.fail(
          new TokenError('Failed to revoke magic links', TokenErrorCodes.TOKEN_INVALID)
        )
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[MagicLinkService] revokeAllForEmail error:', error)
      return Result.fail(
        new TokenError(
          error instanceof Error ? error.message : 'Failed to revoke magic links',
          TokenErrorCodes.TOKEN_INVALID
        )
      )
    }
  }

  /**
   * Clean up expired tokens
   */
  async cleanupExpiredTokens(): Promise<Result<number, TokenError>> {
    try {
      const now = new Date().toISOString()

      const { data, error } = await this.client
        .from(MAGIC_LINKS_TABLE)
        .delete()
        .lt('expires_at', now)
        .select('id')

      if (error) {
        console.error('[MagicLinkService] Failed to cleanup tokens:', error)
        return Result.fail(
          new TokenError('Failed to cleanup expired tokens', TokenErrorCodes.TOKEN_INVALID)
        )
      }

      return Result.ok(data?.length ?? 0)
    } catch (error) {
      console.error('[MagicLinkService] cleanupExpiredTokens error:', error)
      return Result.fail(
        new TokenError(
          error instanceof Error ? error.message : 'Failed to cleanup expired tokens',
          TokenErrorCodes.TOKEN_INVALID
        )
      )
    }
  }

  /**
   * Generate a cryptographically secure token
   */
  private generateSecureToken(): string {
    const bytes = new Uint8Array(TOKEN_LENGTH / 2)
    crypto.getRandomValues(bytes)
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }

  /**
   * Hash a token using SHA-256
   */
  private async hashToken(token: string): Promise<string> {
    const encoder = new TextEncoder()
    const data = encoder.encode(token)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  }
}

/**
 * Create a magic link service instance
 */
export function createMagicLinkService(
  client: SupabaseClient,
  tokenExpiryMinutes?: number
): MagicLinkService {
  return new MagicLinkService(client, tokenExpiryMinutes)
}
