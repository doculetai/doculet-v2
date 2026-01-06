/**
 * ShareToken Value Object
 *
 * Cryptographically secure token for document sharing links.
 * Format: 32-character alphanumeric string (URL-safe)
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const TOKEN_LENGTH = 32
const TOKEN_REGEX = /^[A-Za-z0-9]{32}$/

export class ShareToken {
  private readonly _value: string

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  /**
   * Get a shortened version for display (first 6 chars)
   */
  get shortened(): string {
    return `${this._value.slice(0, 6)}...`
  }

  /**
   * Create from existing token string
   */
  static create(value: string): Result<ShareToken, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Token is required', 'token'))
    }

    const trimmed = value.trim()

    if (!TOKEN_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError(
          `Token must be ${TOKEN_LENGTH} alphanumeric characters`,
          'token'
        )
      )
    }

    return Result.ok(new ShareToken(trimmed))
  }

  /**
   * Generate a new cryptographically secure token
   */
  static generate(): ShareToken {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    const randomBytes = crypto.getRandomValues(new Uint8Array(TOKEN_LENGTH))
    let token = ''

    for (let i = 0; i < TOKEN_LENGTH; i++) {
      const byte = randomBytes[i] ?? 0
      token += chars[byte % chars.length]
    }

    return new ShareToken(token)
  }

  /**
   * Build the full share URL
   */
  toUrl(baseUrl: string): string {
    const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
    return `${base}/share/${this._value}`
  }

  equals(other: ShareToken): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
