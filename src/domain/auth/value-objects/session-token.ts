/**
 * SessionToken Value Object
 *
 * Immutable value object representing a session token.
 * Used for tracking authenticated user sessions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const TOKEN_LENGTH = 64

interface SessionTokenState {
  token: string
  createdAt: Date
  expiresAt: Date
  lastActivityAt: Date
}

export class SessionToken {
  private readonly _value: string
  private readonly _createdAt: Date
  private readonly _expiresAt: Date
  private readonly _lastActivityAt: Date

  private constructor(
    value: string,
    createdAt: Date = new Date(),
    expiresAt: Date = new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h default
    lastActivityAt: Date = new Date()
  ) {
    this._value = value
    this._createdAt = createdAt
    this._expiresAt = expiresAt
    this._lastActivityAt = lastActivityAt
  }

  /**
   * Get the token value
   */
  get value(): string {
    return this._value
  }

  /**
   * Alias for value (backwards compatibility)
   */
  get token(): string {
    return this._value
  }

  /**
   * Get the creation timestamp (returns a copy to preserve immutability)
   */
  get createdAt(): Date {
    return new Date(this._createdAt.getTime())
  }

  /**
   * Get the expiration timestamp (returns a copy to preserve immutability)
   */
  get expiresAt(): Date {
    return new Date(this._expiresAt.getTime())
  }

  /**
   * Get the last activity timestamp (returns a copy to preserve immutability)
   */
  get lastActivityAt(): Date {
    return new Date(this._lastActivityAt.getTime())
  }

  /**
   * Get a shortened version for logging (first and last 8 chars)
   */
  get shortened(): string {
    if (this._value.length <= 16) return this._value
    return `${this._value.substring(0, 8)}...${this._value.substring(this._value.length - 8)}`
  }

  /**
   * Generate a new session token
   */
  static generate(): SessionToken {
    const bytes = new Uint8Array(TOKEN_LENGTH / 2)
    crypto.getRandomValues(bytes)
    const token = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
    return new SessionToken(token)
  }

  /**
   * Create from existing value with validation
   */
  static create(value: string): Result<SessionToken, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Session token is required', 'sessionToken'))
    }

    const trimmed = value.trim()

    if (!SessionToken.isValidFormat(trimmed)) {
      return Result.fail(new ValidationError('Invalid session token format', 'sessionToken'))
    }

    return Result.ok(new SessionToken(trimmed))
  }

  /**
   * Create from trusted source (e.g., database)
   */
  static fromTrusted(value: string): SessionToken {
    return new SessionToken(value)
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(state: SessionTokenState): SessionToken {
    return new SessionToken(
      state.token,
      state.createdAt,
      state.expiresAt,
      state.lastActivityAt
    )
  }

  /**
   * Validate token format
   */
  static isValidFormat(value: string): boolean {
    if (!value || typeof value !== 'string') return false
    return /^[a-f0-9]{64}$/i.test(value)
  }

  /**
   * Check if token matches a string value
   */
  matches(value: string): boolean {
    return this._value === value
  }

  /**
   * Update last activity timestamp and return a new instance (immutable)
   */
  touch(): SessionToken {
    return new SessionToken(
      this._value,
      this._createdAt,
      this._expiresAt,
      new Date()
    )
  }

  /**
   * Check equality with another token
   */
  equals(other: SessionToken): boolean {
    return this._value === other._value
  }

  /**
   * String representation (masked for security)
   */
  toString(): string {
    return this.shortened
  }

  /**
   * JSON serialization
   */
  toJSON(): string {
    return this._value
  }
}
