/**
 * InvitationToken Value Object
 *
 * Secure 32-character token for sponsor invitation links.
 * Uses nanoid-style alphanumeric characters for URL safety.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const TOKEN_LENGTH = 32
const TOKEN_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
const TOKEN_PATTERN = /^[A-Za-z0-9]{32}$/

export class InvitationToken {
  private readonly _value: string
  private declare readonly _brand: 'InvitationToken'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  equals(other: InvitationToken): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }

  /**
   * Generate a new secure invitation token
   */
  static generate(): InvitationToken {
    const bytes = new Uint8Array(TOKEN_LENGTH)
    crypto.getRandomValues(bytes)

    let token = ''
    for (let i = 0; i < TOKEN_LENGTH; i++) {
      const byteValue = bytes[i] ?? 0
      token += TOKEN_CHARS[byteValue % TOKEN_CHARS.length]
    }

    return new InvitationToken(token)
  }

  /**
   * Create from existing token string (from database or URL)
   */
  static fromString(value: string): Result<InvitationToken, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Token is required', 'token'))
    }

    if (!TOKEN_PATTERN.test(value)) {
      return Result.fail(
        new ValidationError(
          'Token must be exactly 32 alphanumeric characters',
          'token'
        )
      )
    }

    return Result.ok(new InvitationToken(value))
  }

  /**
   * Check if a string is a valid invitation token format
   */
  static isValid(value: unknown): value is string {
    return typeof value === 'string' && TOKEN_PATTERN.test(value)
  }

  /**
   * Get the URL path segment for this token
   */
  toUrlSegment(): string {
    return encodeURIComponent(this._value)
  }
}
