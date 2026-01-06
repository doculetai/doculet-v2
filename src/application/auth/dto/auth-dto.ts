/**
 * Auth DTOs (Data Transfer Objects)
 *
 * DTOs for the authentication module. These are used for
 * transferring data between layers without exposing domain internals.
 */

import type { SessionStatus } from '@/domain/auth/aggregates/auth-session'
import type { LoginAttemptStatus } from '@/domain/auth/entities/login-attempt'

/**
 * Session information returned to clients
 */
export interface SessionDTO {
  readonly id: string
  readonly userId: string
  readonly status: SessionStatus
  readonly ipAddress?: string
  readonly userAgent?: string
  readonly deviceFingerprint?: string
  readonly createdAt: Date
  readonly expiresAt: Date
  readonly lastActivityAt: Date
  readonly isCurrentSession?: boolean
}

/**
 * Result of a successful login
 */
export interface LoginResultDTO {
  readonly session: SessionDTO
  readonly accessToken: string
  readonly refreshToken?: string
  readonly expiresIn: number
  readonly user: {
    readonly id: string
    readonly email: string
    readonly role: string
    readonly fullName?: string
    readonly has2FA: boolean
  }
}

/**
 * Result when TOTP is required during login
 */
export interface TotpRequiredDTO {
  readonly totpRequired: true
  readonly pendingSessionToken: string
  readonly message: string
}

/**
 * TOTP setup information returned when enabling 2FA
 */
export interface TotpSetupDTO {
  readonly secret: string
  readonly totpUri: string
  readonly qrCodeDataUrl?: string
  readonly backupCodes: string[]
  readonly issuer: string
  readonly accountName: string
}

/**
 * TOTP status for a user
 */
export interface TotpStatusDTO {
  readonly enabled: boolean
  readonly enabledAt?: Date
  readonly method?: 'totp' | 'sms' | 'email'
  readonly backupCodesRemaining?: number
}

/**
 * Login history entry
 */
export interface LoginHistoryDTO {
  readonly id: string
  readonly email: string
  readonly status: LoginAttemptStatus
  readonly ipAddress: string
  readonly userAgent?: string
  readonly failureReason?: string
  readonly attemptedAt: Date
  readonly location?: {
    readonly city?: string
    readonly country?: string
  }
}

/**
 * Magic link request result
 */
export interface MagicLinkRequestDTO {
  readonly sent: boolean
  readonly email: string
  readonly expiresIn: number
  readonly message: string
}

/**
 * Password reset request result
 */
export interface PasswordResetRequestDTO {
  readonly sent: boolean
  readonly email: string
  readonly expiresIn: number
  readonly message: string
}

/**
 * Password change result
 */
export interface PasswordChangeDTO {
  readonly success: boolean
  readonly message: string
  readonly sessionRevoked: boolean
}

/**
 * Logout result
 */
export interface LogoutResultDTO {
  readonly success: boolean
  readonly sessionId: string
  readonly message: string
}

/**
 * Logout all sessions result
 */
export interface LogoutAllResultDTO {
  readonly success: boolean
  readonly sessionsRevoked: number
  readonly message: string
}
