/**
 * Email Value Object
 *
 * Immutable value object representing a valid email address.
 * Ensures email format validation at construction time.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export class Email {
  private readonly _value: string

  private constructor(value: string) {
    this._value = value.toLowerCase().trim()
  }

  /**
   * Get the email address value
   */
  get value(): string {
    return this._value
  }

  /**
   * Get the domain part of the email
   */
  get domain(): string {
    const parts = this._value.split('@')
    return parts[1] ?? ''
  }

  /**
   * Get the local part (before @) of the email
   */
  get localPart(): string {
    const parts = this._value.split('@')
    return parts[0] ?? ''
  }

  /**
   * Create an Email value object with validation
   */
  static create(value: string): Result<Email, ValidationError> {
    const trimmed = value.trim()

    if (!trimmed) {
      return Result.fail(new ValidationError('Email is required', 'email'))
    }

    if (trimmed.length > 254) {
      return Result.fail(new ValidationError('Email is too long', 'email'))
    }

    if (!EMAIL_REGEX.test(trimmed)) {
      return Result.fail(new ValidationError('Invalid email format', 'email'))
    }

    return Result.ok(new Email(trimmed))
  }

  /**
   * Create an Email without validation (for trusted sources like database)
   * Use with caution - only for data that has already been validated
   */
  static fromTrusted(value: string): Email {
    return new Email(value)
  }

  /**
   * Check equality with another Email
   */
  equals(other: Email): boolean {
    return this._value === other._value
  }

  /**
   * String representation
   */
  toString(): string {
    return this._value
  }

  /**
   * JSON serialization
   */
  toJSON(): string {
    return this._value
  }
}
