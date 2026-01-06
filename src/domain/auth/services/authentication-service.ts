/**
 * Authentication Service Interface
 *
 * Domain-level interface for authentication operations.
 * This abstraction allows the domain layer to remain independent of
 * infrastructure concerns (Supabase, Firebase, etc.).
 *
 * Implementations should handle:
 * - User authentication (email/password, OAuth, magic links)
 * - Session management
 * - Email verification
 * - Password management
 * - Two-factor authentication
 */

import type { AsyncResult } from '@/domain/shared/types/result'
import { DomainError } from '@/domain/shared/types/result'
import {
  InvalidCredentialsError,
  TotpRequiredError,
  SessionExpiredError,
  TooManyAttemptsError,
  AccountLockedError,
} from '../errors/auth-errors'

// ============================================================================
// Types
// ============================================================================

/**
 * Authentication result returned on successful sign-in
 */
export interface AuthenticationResult {
  readonly userId: string
  readonly email: string
  readonly accessToken: string
  readonly refreshToken: string
  readonly expiresAt: Date
  readonly emailVerified: boolean
}

/**
 * Session information for authenticated users
 */
export interface SessionResult {
  readonly userId: string
  readonly email: string
  readonly accessToken: string
  readonly refreshToken?: string
  readonly expiresAt: Date
}

/**
 * Sign-up result - may require email verification
 */
export interface SignUpResult {
  readonly userId: string
  readonly email: string
  readonly requiresEmailVerification: boolean
  readonly session?: SessionResult
}

/**
 * Sign-in result - may require 2FA
 */
export interface SignInResult {
  readonly success: boolean
  readonly session?: SessionResult
  readonly requiresTOTP?: boolean
  readonly requiresEmailVerification?: boolean
  readonly pendingSessionToken?: string
  readonly user?: {
    readonly id: string
    readonly email: string
    readonly emailVerified: boolean
  }
}

/**
 * User metadata for sign-up
 */
export interface SignUpMetadata {
  readonly firstName?: string
  readonly lastName?: string
  readonly role?: string
  readonly [key: string]: unknown
}

/**
 * Authentication error types
 */
export type AuthenticationError =
  | InvalidCredentialsError
  | TotpRequiredError
  | SessionExpiredError
  | TooManyAttemptsError
  | AccountLockedError
  | AuthServiceError

/**
 * Generic authentication service error
 */
export class AuthServiceError extends DomainError {
  readonly code: string

  constructor(message: string, code: string = 'AUTH_SERVICE_ERROR') {
    super(message)
    this.name = 'AuthServiceError'
    this.code = code
  }
}

// ============================================================================
// Interface
// ============================================================================

/**
 * Authentication Service Interface
 *
 * Provides a clean abstraction for authentication operations.
 * This interface should be implemented by infrastructure services
 * (e.g., SupabaseAuthenticationService, FirebaseAuthenticationService).
 */
export interface IAuthenticationService {
  // -------------------------------------------------------------------------
  // Authentication Methods
  // -------------------------------------------------------------------------

  /**
   * Sign up a new user with email and password
   *
   * @param email - User's email address
   * @param password - User's password
   * @param metadata - Optional user metadata (name, role, etc.)
   * @returns SignUpResult or error
   */
  signUp(
    email: string,
    password: string,
    metadata?: SignUpMetadata
  ): AsyncResult<SignUpResult, AuthServiceError>

  /**
   * Sign in with email and password
   *
   * @param email - User's email address
   * @param password - User's password
   * @returns SignInResult (may require 2FA or email verification)
   */
  signIn(
    email: string,
    password: string
  ): AsyncResult<SignInResult, InvalidCredentialsError | TooManyAttemptsError | AccountLockedError | AuthServiceError>

  /**
   * Sign in with OAuth provider (Google, etc.)
   *
   * @param provider - OAuth provider name
   * @param redirectTo - URL to redirect after OAuth flow
   * @returns OAuth URL to redirect the user to
   */
  signInWithOAuth(
    provider: 'google' | 'github' | 'apple',
    redirectTo?: string
  ): AsyncResult<{ url: string }, AuthServiceError>

  /**
   * Sign in with magic link (passwordless)
   *
   * @param email - User's email address
   * @param redirectTo - URL to redirect after clicking magic link
   */
  signInWithMagicLink(
    email: string,
    redirectTo?: string
  ): AsyncResult<void, AuthServiceError>

  /**
   * Sign out the current user
   */
  signOut(): AsyncResult<void, AuthServiceError>

  // -------------------------------------------------------------------------
  // Session Management
  // -------------------------------------------------------------------------

  /**
   * Get the current session if it exists
   */
  getSession(): AsyncResult<SessionResult | null, AuthServiceError>

  /**
   * Refresh the current session
   */
  refreshSession(): AsyncResult<SessionResult, SessionExpiredError | AuthServiceError>

  /**
   * Verify session token validity
   *
   * @param token - Session token to verify
   */
  verifySession(token: string): AsyncResult<SessionResult, SessionExpiredError | AuthServiceError>

  // -------------------------------------------------------------------------
  // Email Verification
  // -------------------------------------------------------------------------

  /**
   * Verify user's email with OTP token
   *
   * @param token - Email verification token
   */
  verifyEmail(token: string): AsyncResult<void, AuthServiceError>

  /**
   * Resend email verification
   *
   * @param email - User's email address
   */
  resendVerificationEmail(email: string): AsyncResult<void, AuthServiceError>

  // -------------------------------------------------------------------------
  // Password Management
  // -------------------------------------------------------------------------

  /**
   * Send password reset email
   *
   * @param email - User's email address
   */
  sendPasswordResetEmail(email: string): AsyncResult<void, AuthServiceError>

  /**
   * Reset password using reset token
   *
   * @param token - Password reset token
   * @param newPassword - New password
   */
  resetPassword(token: string, newPassword: string): AsyncResult<void, AuthServiceError>

  /**
   * Update current user's password
   *
   * @param currentPassword - Current password for verification
   * @param newPassword - New password
   */
  updatePassword(
    currentPassword: string,
    newPassword: string
  ): AsyncResult<void, InvalidCredentialsError | AuthServiceError>

  // -------------------------------------------------------------------------
  // Two-Factor Authentication
  // -------------------------------------------------------------------------

  /**
   * Verify TOTP code during sign-in
   *
   * @param pendingSessionToken - Token from initial sign-in
   * @param code - TOTP code from authenticator app
   */
  verifyTOTP(
    pendingSessionToken: string,
    code: string
  ): AsyncResult<SessionResult, AuthServiceError>

  /**
   * Verify backup code during sign-in
   *
   * @param pendingSessionToken - Token from initial sign-in
   * @param backupCode - Backup recovery code
   */
  verifyBackupCode(
    pendingSessionToken: string,
    backupCode: string
  ): AsyncResult<SessionResult, AuthServiceError>
}

// ============================================================================
// Default Export
// ============================================================================

export type {
  IAuthenticationService as AuthenticationService,
}
