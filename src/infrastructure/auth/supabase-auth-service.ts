/**
 * Supabase Auth Service
 *
 * Wraps Supabase Auth for domain-level authentication operations.
 * Provides a consistent interface for various authentication methods.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types'
import {
  type AuthResult,
  type Session,
  AuthError,
  AuthErrorCodes,
  type AuthServiceConfig,
} from './types'

/**
 * Auth service interface
 */
export interface IAuthService {
  signInWithEmail(email: string, password: string): Promise<Result<AuthResult, AuthError>>
  signInWithGoogle(): Promise<Result<{ url: string }, AuthError>>
  signInWithMagicLink(email: string): Promise<Result<void, AuthError>>
  signOut(): Promise<Result<void, AuthError>>
  getSession(): Promise<Result<Session | null, AuthError>>
  refreshSession(): Promise<Result<Session, AuthError>>
  resetPassword(email: string): Promise<Result<void, AuthError>>
  updatePassword(newPassword: string): Promise<Result<void, AuthError>>
  verifyEmail(token: string): Promise<Result<void, AuthError>>
}

/**
 * Supabase implementation of IAuthService
 */
export class SupabaseAuthService implements IAuthService {
  private readonly client: SupabaseClient

  constructor(client: SupabaseClient, _config: Partial<AuthServiceConfig> = {}) {
    this.client = client
  }

  /**
   * Sign in with email and password
   */
  async signInWithEmail(email: string, password: string): Promise<Result<AuthResult, AuthError>> {
    try {
      const { data, error } = await this.client.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password,
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.user || !data.session) {
        return Result.fail(new AuthError('Authentication failed', AuthErrorCodes.UNKNOWN_ERROR))
      }

      return Result.ok({
        userId: data.user.id,
        email: data.user.email ?? email,
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: new Date((data.session.expires_at ?? 0) * 1000),
      })
    } catch (error) {
      console.error('[SupabaseAuthService] signInWithEmail error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Sign in failed',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Get Google OAuth URL for sign-in
   */
  async signInWithGoogle(): Promise<Result<{ url: string }, AuthError>> {
    try {
      const { data, error } = await this.client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.url) {
        return Result.fail(new AuthError('Failed to get OAuth URL', AuthErrorCodes.OAUTH_ERROR))
      }

      return Result.ok({ url: data.url })
    } catch (error) {
      console.error('[SupabaseAuthService] signInWithGoogle error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Google sign in failed',
          AuthErrorCodes.OAUTH_ERROR
        )
      )
    }
  }

  /**
   * Send magic link for passwordless sign-in
   */
  async signInWithMagicLink(email: string): Promise<Result<void, AuthError>> {
    try {
      const { error } = await this.client.auth.signInWithOtp({
        email: email.toLowerCase().trim(),
        options: {
          emailRedirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
        },
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthService] signInWithMagicLink error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to send magic link',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Sign out the current user
   */
  async signOut(): Promise<Result<void, AuthError>> {
    try {
      const { error } = await this.client.auth.signOut()

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthService] signOut error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Sign out failed',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Get the current session
   */
  async getSession(): Promise<Result<Session | null, AuthError>> {
    try {
      const { data, error } = await this.client.auth.getSession()

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.session) {
        return Result.ok(null)
      }

      return Result.ok({
        userId: data.session.user.id,
        email: data.session.user.email ?? '',
        accessToken: data.session.access_token,
        expiresAt: new Date((data.session.expires_at ?? 0) * 1000),
      })
    } catch (error) {
      console.error('[SupabaseAuthService] getSession error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to get session',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Refresh the current session
   */
  async refreshSession(): Promise<Result<Session, AuthError>> {
    try {
      const { data, error } = await this.client.auth.refreshSession()

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.session) {
        return Result.fail(new AuthError('No session to refresh', AuthErrorCodes.SESSION_EXPIRED))
      }

      return Result.ok({
        userId: data.session.user.id,
        email: data.session.user.email ?? '',
        accessToken: data.session.access_token,
        expiresAt: new Date((data.session.expires_at ?? 0) * 1000),
      })
    } catch (error) {
      console.error('[SupabaseAuthService] refreshSession error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to refresh session',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Send password reset email
   */
  async resetPassword(email: string): Promise<Result<void, AuthError>> {
    try {
      const { error } = await this.client.auth.resetPasswordForEmail(email.toLowerCase().trim(), {
        redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password`,
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthService] resetPassword error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to send password reset email',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Update the current user's password
   */
  async updatePassword(newPassword: string): Promise<Result<void, AuthError>> {
    try {
      const { error } = await this.client.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthService] updatePassword error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to update password',
          AuthErrorCodes.SERVICE_UNAVAILABLE
        )
      )
    }
  }

  /**
   * Verify email with OTP token
   */
  async verifyEmail(token: string): Promise<Result<void, AuthError>> {
    try {
      const { error } = await this.client.auth.verifyOtp({
        token_hash: token,
        type: 'email',
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthService] verifyEmail error:', error)
      return Result.fail(
        new AuthError(
          error instanceof Error ? error.message : 'Failed to verify email',
          AuthErrorCodes.TOKEN_INVALID
        )
      )
    }
  }

  /**
   * Map Supabase auth errors to our domain AuthError
   */
  private mapSupabaseError(error: { message: string; status?: number }): AuthError {
    const message = error.message.toLowerCase()

    if (message.includes('invalid login credentials') || message.includes('invalid password')) {
      return new AuthError('Invalid email or password', AuthErrorCodes.INVALID_CREDENTIALS)
    }

    if (message.includes('email not confirmed')) {
      return new AuthError('Please verify your email address', AuthErrorCodes.EMAIL_NOT_VERIFIED)
    }

    if (message.includes('user not found')) {
      return new AuthError('User not found', AuthErrorCodes.USER_NOT_FOUND)
    }

    if (message.includes('user disabled') || message.includes('user banned')) {
      return new AuthError('Account has been disabled', AuthErrorCodes.USER_DISABLED)
    }

    if (message.includes('too many requests') || message.includes('rate limit')) {
      return new AuthError('Too many attempts. Please try again later', AuthErrorCodes.TOO_MANY_ATTEMPTS)
    }

    if (message.includes('expired') || message.includes('session expired')) {
      return new AuthError('Session has expired', AuthErrorCodes.SESSION_EXPIRED)
    }

    if (message.includes('token') && message.includes('invalid')) {
      return new AuthError('Invalid token', AuthErrorCodes.TOKEN_INVALID)
    }

    if (message.includes('token') && message.includes('expired')) {
      return new AuthError('Token has expired', AuthErrorCodes.TOKEN_EXPIRED)
    }

    return new AuthError(error.message, AuthErrorCodes.UNKNOWN_ERROR)
  }
}

/**
 * Create a Supabase auth service instance
 */
export function createSupabaseAuthService(
  client: SupabaseClient,
  config?: Partial<AuthServiceConfig>
): SupabaseAuthService {
  return new SupabaseAuthService(client, config)
}
