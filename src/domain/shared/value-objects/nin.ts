/**
 * NIN (National Identification Number) Value Object
 *
 * Nigerian 11-digit National Identification Number.
 * Used for identity verification via Dojah API.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

const NIN_REGEX = /^\d{11}$/

export class NIN {
  private readonly _value: string

  private constructor(value: string) {
    this._value = value
  }

  /**
   * Get the raw NIN value
   * WARNING: Only use for API calls, not for display
   */
  get value(): string {
    return this._value
  }

  /**
   * Get masked NIN for display (shows last 4 digits only)
   */
  get masked(): string {
    return `*******${this._value.slice(-4)}`
  }

  /**
   * Create a NIN with validation
   */
  static create(value: string): Result<NIN, ValidationError> {
    if (!value) {
      return Result.fail(new ValidationError('NIN is required', 'nin'))
    }

    const trimmed = value.trim().replace(/\s/g, '')

    if (!trimmed) {
      return Result.fail(new ValidationError('NIN is required', 'nin'))
    }

    if (!NIN_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('NIN must be exactly 11 digits', 'nin')
      )
    }

    return Result.ok(new NIN(trimmed))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: string): NIN {
    return new NIN(value)
  }

  /**
   * Validate format without creating instance
   */
  static isValid(value: string): boolean {
    return NIN_REGEX.test(value.trim().replace(/\s/g, ''))
  }

  /**
   * Check equality
   */
  equals(other: NIN): boolean {
    return this._value === other._value
  }

  /**
   * String representation (masked for safety)
   */
  toString(): string {
    return this.masked
  }

  /**
   * JSON serialization (masked)
   */
  toJSON(): string {
    return this.masked
  }
}
