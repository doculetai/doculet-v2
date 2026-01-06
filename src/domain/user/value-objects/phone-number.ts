/**
 * PhoneNumber Value Object
 *
 * Nigerian phone number with validation and formatting.
 * Supports +234 international and local formats.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

// Nigerian phone number patterns
const NIGERIA_INTL_REGEX = /^\+234[0-9]{10}$/
const NIGERIA_LOCAL_REGEX = /^0[789][01][0-9]{8}$/

export class PhoneNumber {
  private readonly _value: string // Stored in E.164 format (+234...)

  private constructor(value: string) {
    this._value = value
  }

  /**
   * Get the full E.164 format (+234XXXXXXXXXX)
   */
  get value(): string {
    return this._value
  }

  /**
   * Get local format (0XXXXXXXXXX)
   */
  get localFormat(): string {
    return '0' + this._value.slice(4)
  }

  /**
   * Get formatted display (e.g., +234 801 234 5678)
   */
  get displayFormat(): string {
    const digits = this._value.slice(4)
    return `+234 ${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
  }

  /**
   * Get masked version for privacy (e.g., +234 *** *** 5678)
   */
  get masked(): string {
    const last4 = this._value.slice(-4)
    return `+234 *** *** ${last4}`
  }

  /**
   * Get the network prefix (e.g., 801, 903)
   */
  get networkPrefix(): string {
    return this._value.slice(4, 7)
  }

  /**
   * Create a PhoneNumber with validation
   */
  static create(value: string): Result<PhoneNumber, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Phone number is required', 'phone'))
    }

    const cleaned = value.replace(/[\s-()]/g, '').trim()

    // Check international format
    if (NIGERIA_INTL_REGEX.test(cleaned)) {
      return Result.ok(new PhoneNumber(cleaned))
    }

    // Check local format and convert to international
    if (NIGERIA_LOCAL_REGEX.test(cleaned)) {
      const international = '+234' + cleaned.slice(1)
      return Result.ok(new PhoneNumber(international))
    }

    return Result.fail(
      new ValidationError(
        'Invalid Nigerian phone number. Use +234XXXXXXXXXX or 0XXXXXXXXXX format',
        'phone'
      )
    )
  }

  /**
   * Create from trusted source
   */
  static fromTrusted(value: string): PhoneNumber {
    return new PhoneNumber(value)
  }

  equals(other: PhoneNumber): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this.displayFormat
  }

  toJSON(): string {
    return this._value
  }
}
