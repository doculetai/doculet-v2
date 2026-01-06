/**
 * CSRF Protection
 *
 * Cross-Site Request Forgery protection using double-submit cookie pattern.
 * Generates and validates CSRF tokens for form submissions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const TOKEN_LENGTH = 32
const TOKEN_EXPIRY_HOURS = 24

/**
 * CSRF token data
 */
export interface CsrfTokenData {
  readonly token: string
  readonly expiresAt: Date
}

/**
 * CSRF protection interface
 */
export interface ICsrfProtection {
  generateToken(): CsrfTokenData
  validateToken(token: string, cookieToken: string): Result<void, ValidationError>
  getTokenFromCookie(cookies: string): string | null
}

/**
 * CSRF protection implementation
 */
export class CsrfProtection implements ICsrfProtection {
  private readonly tokenExpiryHours: number
  private readonly cookieName: string

  constructor(
    tokenExpiryHours: number = TOKEN_EXPIRY_HOURS,
    cookieName: string = '__csrf'
  ) {
    this.tokenExpiryHours = tokenExpiryHours
    this.cookieName = cookieName
  }

  /**
   * Generate a new CSRF token
   */
  generateToken(): CsrfTokenData {
    const bytes = new Uint8Array(TOKEN_LENGTH)
    crypto.getRandomValues(bytes)

    const token = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')

    const expiresAt = new Date(Date.now() + this.tokenExpiryHours * 60 * 60 * 1000)

    return { token, expiresAt }
  }

  /**
   * Validate a CSRF token against the cookie value
   */
  validateToken(token: string, cookieToken: string): Result<void, ValidationError> {
    if (!token || !cookieToken) {
      return Result.fail(new ValidationError('CSRF token is required', 'csrf'))
    }

    // Constant-time comparison
    if (!this.constantTimeCompare(token, cookieToken)) {
      return Result.fail(new ValidationError('Invalid CSRF token', 'csrf'))
    }

    return Result.ok(undefined)
  }

  /**
   * Extract CSRF token from cookie header
   */
  getTokenFromCookie(cookies: string): string | null {
    if (!cookies) return null

    const cookieArray = cookies.split(';')
    for (const cookie of cookieArray) {
      const [name, value] = cookie.trim().split('=')
      if (name === this.cookieName && value) {
        return decodeURIComponent(value)
      }
    }

    return null
  }

  /**
   * Get the cookie name used for CSRF
   */
  getCookieName(): string {
    return this.cookieName
  }

  /**
   * Generate cookie header value
   */
  generateCookieHeader(tokenData: CsrfTokenData): string {
    const expires = tokenData.expiresAt.toUTCString()
    return `${this.cookieName}=${tokenData.token}; Path=/; HttpOnly; SameSite=Strict; Expires=${expires}`
  }

  /**
   * Constant-time string comparison to prevent timing attacks
   */
  private constantTimeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false
    }

    let result = 0
    for (let i = 0; i < a.length; i++) {
      result |= a.charCodeAt(i) ^ b.charCodeAt(i)
    }

    return result === 0
  }
}

/**
 * Singleton CSRF protection instance
 */
let csrfProtection: CsrfProtection | null = null

/**
 * Get or create CSRF protection instance
 */
export function getCsrfProtection(): CsrfProtection {
  if (!csrfProtection) {
    csrfProtection = new CsrfProtection()
  }
  return csrfProtection
}

/**
 * Create a new CSRF protection instance
 */
export function createCsrfProtection(
  tokenExpiryHours?: number,
  cookieName?: string
): CsrfProtection {
  return new CsrfProtection(tokenExpiryHours, cookieName)
}

/**
 * Middleware helper to validate CSRF token from request
 */
export function validateCsrfFromRequest(
  headers: Headers,
  cookies: string
): Result<void, ValidationError> {
  const csrf = getCsrfProtection()

  // Get token from header (preferred) or form data
  const headerToken =
    headers.get('x-csrf-token') ??
    headers.get('x-xsrf-token') ??
    headers.get('csrf-token')

  if (!headerToken) {
    return Result.fail(new ValidationError('CSRF token missing from request', 'csrf'))
  }

  // Get token from cookie
  const cookieToken = csrf.getTokenFromCookie(cookies)

  if (!cookieToken) {
    return Result.fail(new ValidationError('CSRF cookie missing', 'csrf'))
  }

  return csrf.validateToken(headerToken, cookieToken)
}
