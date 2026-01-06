/**
 * Auth Domain Service
 *
 * Domain logic that doesn't naturally fit within an aggregate.
 * Handles cross-aggregate operations and complex business rules.
 */

import { Result } from '@/domain/shared/types/result'
import { LoginAttempt } from '../entities/login-attempt'
import { TooManyAttemptsError, AccountLockedError } from '../errors/auth-errors'

/**
 * Rate limiting configuration
 */
const RATE_LIMIT_CONFIG = {
  maxAttempts: 5,
  windowMinutes: 15,
  lockoutMinutes: 30,
} as const

/**
 * Login attempt check result
 */
export interface LoginAttemptCheckResult {
  allowed: boolean
  remainingAttempts: number
  lockedUntil?: Date
}

/**
 * Auth domain service
 */
export class AuthDomainService {
  /**
   * Check if login attempt is allowed based on recent attempts
   */
  static checkLoginAttempts(
    recentAttempts: LoginAttempt[]
  ): Result<LoginAttemptCheckResult, AccountLockedError | TooManyAttemptsError> {
    const windowStart = new Date(
      Date.now() - RATE_LIMIT_CONFIG.windowMinutes * 60 * 1000
    )

    // Filter attempts within the window
    const attemptsInWindow = recentAttempts.filter(
      attempt => attempt.attemptedAt >= windowStart
    )

    // Count failed attempts
    const failedAttempts = attemptsInWindow.filter(
      attempt => attempt.status === 'failed' || attempt.status === 'blocked'
    )

    // Check if user is locked out
    const consecutiveFailures = AuthDomainService.countConsecutiveFailures(attemptsInWindow)
    if (consecutiveFailures >= RATE_LIMIT_CONFIG.maxAttempts) {
      const lastAttempt = attemptsInWindow[attemptsInWindow.length - 1]
      if (lastAttempt) {
        const lockedUntil = new Date(
          lastAttempt.attemptedAt.getTime() + RATE_LIMIT_CONFIG.lockoutMinutes * 60 * 1000
        )

        if (new Date() < lockedUntil) {
          return Result.fail(new AccountLockedError(lockedUntil, 'Too many failed login attempts'))
        }
      }
    }

    const remainingAttempts = Math.max(
      0,
      RATE_LIMIT_CONFIG.maxAttempts - failedAttempts.length
    )

    if (remainingAttempts === 0) {
      const retryAfter = new Date(
        Date.now() + RATE_LIMIT_CONFIG.lockoutMinutes * 60 * 1000
      )
      return Result.fail(new TooManyAttemptsError(retryAfter))
    }

    return Result.ok({
      allowed: true,
      remainingAttempts,
    })
  }

  /**
   * Count consecutive failed attempts from the end
   */
  private static countConsecutiveFailures(attempts: LoginAttempt[]): number {
    let count = 0
    // Start from the most recent attempt
    for (let i = attempts.length - 1; i >= 0; i--) {
      const attempt = attempts[i]
      if (attempt && (attempt.status === 'failed' || attempt.status === 'blocked')) {
        count++
      } else if (attempt?.status === 'success') {
        break // Stop counting at first success
      }
    }
    return count
  }

  /**
   * Validate password strength
   */
  static validatePasswordStrength(password: string): {
    isValid: boolean
    score: number
    feedback: string[]
  } {
    const feedback: string[] = []
    let score = 0

    // Length check
    if (password.length >= 8) {
      score += 1
    } else {
      feedback.push('Password should be at least 8 characters')
    }

    if (password.length >= 12) {
      score += 1
    }

    if (password.length >= 16) {
      score += 1
    }

    // Character variety
    if (/[a-z]/.test(password)) {
      score += 1
    } else {
      feedback.push('Add lowercase letters')
    }

    if (/[A-Z]/.test(password)) {
      score += 1
    } else {
      feedback.push('Add uppercase letters')
    }

    if (/\d/.test(password)) {
      score += 1
    } else {
      feedback.push('Add numbers')
    }

    if (/[^a-zA-Z0-9]/.test(password)) {
      score += 1
    } else {
      feedback.push('Add special characters')
    }

    // Penalty for common patterns
    if (/^(password|123456|qwerty)/i.test(password)) {
      score -= 2
      feedback.push('Avoid common passwords')
    }

    // Penalty for repeated characters
    if (/(.)\1{2,}/.test(password)) {
      score -= 1
      feedback.push('Avoid repeated characters')
    }

    return {
      isValid: score >= 4 && password.length >= 8,
      score: Math.max(0, score),
      feedback,
    }
  }

  /**
   * Check if device is trusted
   */
  static isDeviceTrusted(
    deviceFingerprint: string,
    trustedDevices: Array<{ fingerprint: string; expiresAt?: Date }>
  ): boolean {
    return trustedDevices.some(device => {
      if (device.fingerprint !== deviceFingerprint) {
        return false
      }
      if (device.expiresAt && new Date() > device.expiresAt) {
        return false
      }
      return true
    })
  }

  /**
   * Generate a secure random token
   */
  static generateSecureToken(length: number = 32): string {
    const array = new Uint8Array(length)
    crypto.getRandomValues(array)
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('')
  }

  /**
   * Get rate limit configuration
   */
  static getRateLimitConfig(): typeof RATE_LIMIT_CONFIG {
    return { ...RATE_LIMIT_CONFIG }
  }
}
