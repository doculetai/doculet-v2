/**
 * BVN (Bank Verification Number) Value Object
 *
 * Nigerian 11-digit Bank Verification Number.
 * Used for identity verification via Dojah API.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

const BVN_REGEX = /^\d{11}$/

export class BVN {
  private readonly _value: string

  private constructor(value: string) {
    this._value = value
  }

  /**
   * Get the raw BVN value
   * WARNING: Only use for API calls, not for display
   */
  get value(): string {
    return this._value
  }

  /**
   * Get masked BVN for display (shows last 4 digits only)
   */
  get masked(): string {
    return `*******${this._value.slice(-4)}`
  }

  /**
   * Get first few digits (for matching purposes)
   */
  get prefix(): string {
    return this._value.slice(0, 3)
  }

  /**
   * Create a BVN with validation
   */
  static create(value: string): Result<BVN, ValidationError> {
    if (!value) {
      return Result.fail(new ValidationError('BVN is required', 'bvn'))
    }

    const trimmed = value.trim().replace(/\s/g, '')

    if (!trimmed) {
      return Result.fail(new ValidationError('BVN is required', 'bvn'))
    }

    if (!BVN_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('BVN must be exactly 11 digits', 'bvn')
      )
    }

    return Result.ok(new BVN(trimmed))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: string): BVN {
    return new BVN(value)
  }

  /**
   * Validate format without creating instance
   */
  static isValid(value: string): boolean {
    return BVN_REGEX.test(value.trim().replace(/\s/g, ''))
  }

  /**
   * Check equality
   */
  equals(other: BVN): boolean {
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
