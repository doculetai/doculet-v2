/**
 * Auth Infrastructure Types
 *
 * Type definitions for auth services and adapters.
 */

import { DomainError } from '@/domain/shared/types'

/**
 * Auth service result types
 */
export interface AuthResult {
  readonly userId: string
  readonly email: string
  readonly accessToken: string
  readonly refreshToken: string
  readonly expiresAt: Date
}

export interface Session {
  readonly userId: string
  readonly email: string
  readonly accessToken: string
  readonly expiresAt: Date
}

/**
 * Auth error codes
 */
export const AuthErrorCodes = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  INVALID_EMAIL: 'INVALID_EMAIL',
  INVALID_PASSWORD: 'INVALID_PASSWORD',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  USER_NOT_FOUND: 'USER_NOT_FOUND',
  USER_DISABLED: 'USER_DISABLED',
  TOO_MANY_ATTEMPTS: 'TOO_MANY_ATTEMPTS',
  OAUTH_ERROR: 'OAUTH_ERROR',
  MFA_REQUIRED: 'MFA_REQUIRED',
  MFA_INVALID: 'MFA_INVALID',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  UNKNOWN_ERROR: 'UNKNOWN_ERROR',
} as const

export type AuthErrorCode = (typeof AuthErrorCodes)[keyof typeof AuthErrorCodes]

/**
 * Auth error
 */
export class AuthError extends DomainError {
  readonly code: AuthErrorCode

  constructor(message: string, code: AuthErrorCode = AuthErrorCodes.UNKNOWN_ERROR) {
    super(message)
    this.code = code
    this.name = 'AuthError'
  }
}

/**
 * Token error codes
 */
export const TokenErrorCodes = {
  TOKEN_EXPIRED: 'TOKEN_EXPIRED',
  TOKEN_INVALID: 'TOKEN_INVALID',
  TOKEN_NOT_FOUND: 'TOKEN_NOT_FOUND',
  TOKEN_ALREADY_USED: 'TOKEN_ALREADY_USED',
  TOKEN_REVOKED: 'TOKEN_REVOKED',
  GENERATION_FAILED: 'GENERATION_FAILED',
} as const

export type TokenErrorCode = (typeof TokenErrorCodes)[keyof typeof TokenErrorCodes]

/**
 * Token error
 */
export class TokenError extends DomainError {
  readonly code: TokenErrorCode

  constructor(message: string, code: TokenErrorCode = TokenErrorCodes.TOKEN_INVALID) {
    super(message)
    this.code = code
    this.name = 'TokenError'
  }
}

/**
 * TOTP secret types
 */
export interface TotpSecret {
  readonly secret: string
  readonly issuer: string
  readonly accountName: string
  readonly uri: string
}

/**
 * Session entity
 */
export interface SessionEntity {
  readonly id: string
  readonly userId: string
  readonly tokenHash: string
  readonly deviceFingerprint: string | null
  readonly ipAddress: string | null
  readonly userAgent: string | null
  readonly city: string | null
  readonly country: string | null
  readonly isActive: boolean
  readonly lastActivityAt: Date
  readonly expiresAt: Date
  readonly createdAt: Date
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
  readonly createdAt: Date
}

/**
 * Magic link token entity
 */
export interface MagicLinkEntity {
  readonly id: string
  readonly tokenHash: string
  readonly email: string
  readonly userId: string | null
  readonly expiresAt: Date
  readonly usedAt: Date | null
  readonly createdAt: Date
}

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
 * Auth service configuration
 */
export interface AuthServiceConfig {
  readonly sessionTtlSeconds: number
  readonly magicLinkTtlSeconds: number
  readonly maxLoginAttempts: number
  readonly lockoutDurationSeconds: number
}

export const DEFAULT_AUTH_CONFIG: AuthServiceConfig = {
  sessionTtlSeconds: 24 * 60 * 60, // 24 hours
  magicLinkTtlSeconds: 15 * 60, // 15 minutes
  maxLoginAttempts: 5,
  lockoutDurationSeconds: 15 * 60, // 15 minutes
}
