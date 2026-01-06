/**
 * Supabase Authentication Service
 *
 * Implementation of IAuthenticationService using Supabase Auth.
 * This service handles all authentication operations through the Supabase SDK.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import { Result } from '@/domain/shared/types/result'
import type { AsyncResult } from '@/domain/shared/types/result'
import {
  type IAuthenticationService,
  type SessionResult,
  type SignUpResult,
  type SignInResult,
  type SignUpMetadata,
  AuthServiceError,
} from '@/domain/auth/services/authentication-service'
import {
  InvalidCredentialsError,
  TooManyAttemptsError,
  AccountLockedError,
  SessionExpiredError,
} from '@/domain/auth/errors/auth-errors'

// ============================================================================
// Configuration
// ============================================================================

export interface SupabaseAuthConfig {
  /** App URL for redirects */
  appUrl: string
  /** Session TTL in seconds */
  sessionTtlSeconds?: number
}

const DEFAULT_CONFIG: SupabaseAuthConfig = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  sessionTtlSeconds: 24 * 60 * 60, // 24 hours
}

// ============================================================================
// Implementation
// ============================================================================

/**
 * Supabase implementation of IAuthenticationService
 */
export class SupabaseAuthenticationService implements IAuthenticationService {
  private readonly client: SupabaseClient
  private readonly config: SupabaseAuthConfig

  constructor(client: SupabaseClient, config: Partial<SupabaseAuthConfig> = {}) {
    this.client = client
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  // -------------------------------------------------------------------------
  // Authentication Methods
  // -------------------------------------------------------------------------

  async signUp(
    email: string,
    password: string,
    metadata?: SignUpMetadata
  ): AsyncResult<SignUpResult, AuthServiceError> {
    try {
      const { data, error } = await this.client.auth.signUp({
        email: email.toLowerCase().trim(),
        password,
        options: {
          data: metadata,
          emailRedirectTo: `${this.config.appUrl}/auth/callback`,
        },
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.user) {
        return Result.fail(new AuthServiceError('Sign up failed', 'SIGNUP_FAILED'))
      }

      // Supabase may auto-confirm email in development
      const requiresEmailVerification = !data.user.email_confirmed_at

      const result: SignUpResult = {
        userId: data.user.id,
        email: data.user.email || email,
        requiresEmailVerification,
        session: data.session
          ? {
              userId: data.user.id,
              email: data.user.email || email,
              accessToken: data.session.access_token,
              refreshToken: data.session.refresh_token,
              expiresAt: new Date((data.session.expires_at || 0) * 1000),
            }
          : undefined,
      }

      return Result.ok(result)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] signUp error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Sign up failed',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async signIn(
    email: string,
    password: string
  ): AsyncResult<SignInResult, InvalidCredentialsError | TooManyAttemptsError | AccountLockedError | AuthServiceError> {
    try {
      const { data, error } = await this.client.auth.signInWithPassword({
        email: email.toLowerCase().trim(),
        password,
      })

      if (error) {
        const mappedError = this.mapSignInError(error)
        return Result.fail(mappedError)
      }

      if (!data.user || !data.session) {
        return Result.fail(new InvalidCredentialsError())
      }

      // Check if email is verified
      if (!data.user.email_confirmed_at) {
        // Sign out to prevent session from being used
        await this.client.auth.signOut()
        return Result.ok({
          success: false,
          requiresEmailVerification: true,
          user: {
            id: data.user.id,
            email: data.user.email || email,
            emailVerified: false,
          },
        })
      }

      // Check if TOTP is enabled
      const totpEnabled = data.user.user_metadata?.totp_enabled === true

      if (totpEnabled) {
        return Result.ok({
          success: false,
          requiresTOTP: true,
          pendingSessionToken: data.session.access_token,
          user: {
            id: data.user.id,
            email: data.user.email || email,
            emailVerified: true,
          },
        })
      }

      // Full success - return session
      return Result.ok({
        success: true,
        session: {
          userId: data.user.id,
          email: data.user.email || email,
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresAt: new Date((data.session.expires_at || 0) * 1000),
        },
        user: {
          id: data.user.id,
          email: data.user.email || email,
          emailVerified: true,
        },
      })
    } catch (error) {
      console.error('[SupabaseAuthenticationService] signIn error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Sign in failed',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async signInWithOAuth(
    provider: 'google' | 'github' | 'apple',
    redirectTo?: string
  ): AsyncResult<{ url: string }, AuthServiceError> {
    try {
      const { data, error } = await this.client.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: redirectTo || `${this.config.appUrl}/auth/callback`,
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
        return Result.fail(new AuthServiceError('Failed to get OAuth URL', 'OAUTH_ERROR'))
      }

      return Result.ok({ url: data.url })
    } catch (error) {
      console.error('[SupabaseAuthenticationService] signInWithOAuth error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'OAuth sign in failed',
          'OAUTH_ERROR'
        )
      )
    }
  }

  async signInWithMagicLink(
    email: string,
    redirectTo?: string
  ): AsyncResult<void, AuthServiceError> {
    try {
      const { error } = await this.client.auth.signInWithOtp({
        email: email.toLowerCase().trim(),
        options: {
          emailRedirectTo: redirectTo || `${this.config.appUrl}/auth/callback`,
        },
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] signInWithMagicLink error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to send magic link',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async signOut(): AsyncResult<void, AuthServiceError> {
    try {
      const { error } = await this.client.auth.signOut()

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] signOut error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Sign out failed',
          'SERVICE_ERROR'
        )
      )
    }
  }

  // -------------------------------------------------------------------------
  // Session Management
  // -------------------------------------------------------------------------

  async getSession(): AsyncResult<SessionResult | null, AuthServiceError> {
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
        email: data.session.user.email || '',
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: new Date((data.session.expires_at || 0) * 1000),
      })
    } catch (error) {
      console.error('[SupabaseAuthenticationService] getSession error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to get session',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async refreshSession(): AsyncResult<SessionResult, SessionExpiredError | AuthServiceError> {
    try {
      const { data, error } = await this.client.auth.refreshSession()

      if (error) {
        if (error.message.toLowerCase().includes('expired')) {
          return Result.fail(new SessionExpiredError())
        }
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.session) {
        return Result.fail(new SessionExpiredError())
      }

      return Result.ok({
        userId: data.session.user.id,
        email: data.session.user.email || '',
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: new Date((data.session.expires_at || 0) * 1000),
      })
    } catch (error) {
      console.error('[SupabaseAuthenticationService] refreshSession error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to refresh session',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async verifySession(token: string): AsyncResult<SessionResult, SessionExpiredError | AuthServiceError> {
    try {
      const { data, error } = await this.client.auth.getUser(token)

      if (error) {
        if (error.message.toLowerCase().includes('expired') || error.message.toLowerCase().includes('invalid')) {
          return Result.fail(new SessionExpiredError())
        }
        return Result.fail(this.mapSupabaseError(error))
      }

      if (!data.user) {
        return Result.fail(new SessionExpiredError())
      }

      // Get current session for full session info
      const sessionResult = await this.getSession()
      if (Result.isErr(sessionResult)) {
        return Result.fail(new SessionExpiredError())
      }

      if (!sessionResult.value) {
        return Result.fail(new SessionExpiredError())
      }

      return Result.ok(sessionResult.value)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] verifySession error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to verify session',
          'SERVICE_ERROR'
        )
      )
    }
  }

  // -------------------------------------------------------------------------
  // Email Verification
  // -------------------------------------------------------------------------

  async verifyEmail(token: string): AsyncResult<void, AuthServiceError> {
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
      console.error('[SupabaseAuthenticationService] verifyEmail error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to verify email',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async resendVerificationEmail(email: string): AsyncResult<void, AuthServiceError> {
    try {
      const { error } = await this.client.auth.resend({
        type: 'signup',
        email: email.toLowerCase().trim(),
        options: {
          emailRedirectTo: `${this.config.appUrl}/auth/callback`,
        },
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] resendVerificationEmail error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to resend verification email',
          'SERVICE_ERROR'
        )
      )
    }
  }

  // -------------------------------------------------------------------------
  // Password Management
  // -------------------------------------------------------------------------

  async sendPasswordResetEmail(email: string): AsyncResult<void, AuthServiceError> {
    try {
      const { error } = await this.client.auth.resetPasswordForEmail(
        email.toLowerCase().trim(),
        {
          redirectTo: `${this.config.appUrl}/auth/reset-password`,
        }
      )

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] sendPasswordResetEmail error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to send password reset email',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async resetPassword(_token: string, newPassword: string): AsyncResult<void, AuthServiceError> {
    try {
      // Note: Supabase handles the token via the redirect flow
      // The user should be authenticated when reaching this point
      const { error } = await this.client.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] resetPassword error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to reset password',
          'SERVICE_ERROR'
        )
      )
    }
  }

  async updatePassword(
    _currentPassword: string,
    newPassword: string
  ): AsyncResult<void, InvalidCredentialsError | AuthServiceError> {
    try {
      // Note: Supabase doesn't require current password verification
      // For better security, you might want to re-authenticate first
      const { error } = await this.client.auth.updateUser({
        password: newPassword,
      })

      if (error) {
        return Result.fail(this.mapSupabaseError(error))
      }

      return Result.ok(undefined)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] updatePassword error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Failed to update password',
          'SERVICE_ERROR'
        )
      )
    }
  }

  // -------------------------------------------------------------------------
  // Two-Factor Authentication
  // -------------------------------------------------------------------------

  async verifyTOTP(
    pendingSessionToken: string,
    code: string
  ): AsyncResult<SessionResult, AuthServiceError> {
    try {
      // This would typically call a custom API endpoint or use Supabase's MFA API
      // For now, we'll make a call to our custom TOTP verification endpoint
      const response = await fetch('/api/v2/auth/totp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${pendingSessionToken}`,
        },
        body: JSON.stringify({
          code,
          pendingSessionToken,
          isSetupVerification: false,
        }),
      })

      const result = await response.json()

      if (!result.success) {
        return Result.fail(new AuthServiceError(result.error || 'TOTP verification failed', 'TOTP_INVALID'))
      }

      // Get the new session after successful TOTP verification
      const sessionResult = await this.getSession()
      if (Result.isErr(sessionResult) || !sessionResult.value) {
        return Result.fail(new AuthServiceError('Failed to get session after TOTP verification', 'SESSION_ERROR'))
      }

      return Result.ok(sessionResult.value)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] verifyTOTP error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'TOTP verification failed',
          'TOTP_ERROR'
        )
      )
    }
  }

  async verifyBackupCode(
    pendingSessionToken: string,
    backupCode: string
  ): AsyncResult<SessionResult, AuthServiceError> {
    try {
      // Similar to TOTP verification but with backup code
      const response = await fetch('/api/v2/auth/totp/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${pendingSessionToken}`,
        },
        body: JSON.stringify({
          code: backupCode,
          pendingSessionToken,
          isBackupCode: true,
          isSetupVerification: false,
        }),
      })

      const result = await response.json()

      if (!result.success) {
        return Result.fail(new AuthServiceError(result.error || 'Backup code verification failed', 'BACKUP_CODE_INVALID'))
      }

      // Get the new session after successful backup code verification
      const sessionResult = await this.getSession()
      if (Result.isErr(sessionResult) || !sessionResult.value) {
        return Result.fail(new AuthServiceError('Failed to get session after backup code verification', 'SESSION_ERROR'))
      }

      return Result.ok(sessionResult.value)
    } catch (error) {
      console.error('[SupabaseAuthenticationService] verifyBackupCode error:', error)
      return Result.fail(
        new AuthServiceError(
          error instanceof Error ? error.message : 'Backup code verification failed',
          'BACKUP_CODE_ERROR'
        )
      )
    }
  }

  // -------------------------------------------------------------------------
  // Private Helpers
  // -------------------------------------------------------------------------

  /**
   * Map Supabase errors to our domain errors
   */
  private mapSupabaseError(error: { message: string; status?: number }): AuthServiceError {
    const message = error.message.toLowerCase()

    if (message.includes('user not found')) {
      return new AuthServiceError('User not found', 'USER_NOT_FOUND')
    }

    if (message.includes('user disabled') || message.includes('user banned')) {
      return new AuthServiceError('Account has been disabled', 'USER_DISABLED')
    }

    if (message.includes('too many requests') || message.includes('rate limit')) {
      return new AuthServiceError('Too many attempts. Please try again later', 'TOO_MANY_ATTEMPTS')
    }

    if (message.includes('expired') || message.includes('session expired')) {
      return new AuthServiceError('Session has expired', 'SESSION_EXPIRED')
    }

    if (message.includes('token') && message.includes('invalid')) {
      return new AuthServiceError('Invalid token', 'TOKEN_INVALID')
    }

    if (message.includes('token') && message.includes('expired')) {
      return new AuthServiceError('Token has expired', 'TOKEN_EXPIRED')
    }

    return new AuthServiceError(error.message, 'UNKNOWN_ERROR')
  }

  /**
   * Map sign-in specific errors
   */
  private mapSignInError(
    error: { message: string; status?: number }
  ): InvalidCredentialsError | TooManyAttemptsError | AccountLockedError | AuthServiceError {
    const message = error.message.toLowerCase()

    if (message.includes('invalid login credentials') || message.includes('invalid password')) {
      return new InvalidCredentialsError()
    }

    if (message.includes('too many requests') || message.includes('rate limit')) {
      return new TooManyAttemptsError()
    }

    if (message.includes('user disabled') || message.includes('user banned') || message.includes('locked')) {
      return new AccountLockedError()
    }

    return this.mapSupabaseError(error)
  }
}

// ============================================================================
// Factory
// ============================================================================

/**
 * Create a SupabaseAuthenticationService instance
 */
export function createSupabaseAuthenticationService(
  client: SupabaseClient,
  config?: Partial<SupabaseAuthConfig>
): SupabaseAuthenticationService {
  return new SupabaseAuthenticationService(client, config)
}
