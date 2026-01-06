/**
 * MagicLinkToken Value Object
 *
 * Immutable value object representing a magic link token for passwordless login.
 * Token expires after 15 minutes.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const TOKEN_EXPIRY_MINUTES = 15
const TOKEN_LENGTH = 64

export class MagicLinkToken {
  private readonly _value: string
  private readonly _email: string
  private readonly _createdAt: Date
  private readonly _expiresAt: Date

  private constructor(value: string, email: string, createdAt: Date, expiresAt: Date) {
    this._value = value
    this._email = email
    this._createdAt = createdAt
    this._expiresAt = expiresAt
  }

  /**
   * Get the token value
   */
  get value(): string {
    return this._value
  }

  /**
   * Get the email this token was issued for
   */
  get email(): string {
    return this._email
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
   * Check if the token has expired
   */
  get isExpired(): boolean {
    return new Date() > this._expiresAt
  }

  /**
   * Get remaining time until expiration in seconds
   */
  get remainingSeconds(): number {
    const remaining = Math.floor((this._expiresAt.getTime() - Date.now()) / 1000)
    return Math.max(0, remaining)
  }

  /**
   * Generate a new magic link token
   */
  static generate(email: string): Result<MagicLinkToken, ValidationError> {
    if (!email || !email.trim()) {
      return Result.fail(new ValidationError('Email is required for magic link', 'email'))
    }

    const token = MagicLinkToken.generateSecureToken()
    const createdAt = new Date()
    const expiresAt = new Date(createdAt.getTime() + TOKEN_EXPIRY_MINUTES * 60 * 1000)

    return Result.ok(new MagicLinkToken(token, email.toLowerCase().trim(), createdAt, expiresAt))
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(
    value: string,
    email: string,
    createdAt: Date,
    expiresAt: Date
  ): MagicLinkToken {
    return new MagicLinkToken(value, email, createdAt, expiresAt)
  }

  /**
   * Validate a token value format
   */
  static isValidFormat(value: string): boolean {
    if (!value || typeof value !== 'string') return false
    return /^[a-f0-9]{64}$/i.test(value)
  }

  /**
   * Generate a cryptographically secure token
   */
  private static generateSecureToken(): string {
    const bytes = new Uint8Array(TOKEN_LENGTH / 2)
    crypto.getRandomValues(bytes)
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
  }

  /**
   * Check equality with another token
   */
  equals(other: MagicLinkToken): boolean {
    return this._value === other._value
  }

  /**
   * Validate the token is valid for the given email
   */
  isValidFor(email: string): boolean {
    return this._email === email.toLowerCase().trim() && !this.isExpired
  }

  /**
   * String representation (masked for security)
   */
  toString(): string {
    return `${this._value.substring(0, 8)}...${this._value.substring(56)}`
  }

  /**
   * JSON serialization
   */
  toJSON(): {
    value: string
    email: string
    createdAt: string
    expiresAt: string
  } {
    return {
      value: this._value,
      email: this._email,
      createdAt: this._createdAt.toISOString(),
      expiresAt: this._expiresAt.toISOString(),
    }
  }
}
