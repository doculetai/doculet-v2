/**
 * Phone Value Object
 *
 * Nigerian phone number with validation.
 * Supports both local (0xxx) and international (+234xxx) formats.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

// Nigerian phone number patterns
const NIGERIAN_LOCAL_REGEX = /^0[789][01]\d{8}$/
const NIGERIAN_INTL_REGEX = /^\+234[789][01]\d{8}$/

export class Phone {
  private readonly _value: string

  private constructor(value: string) {
    // Always store in international format
    this._value = value.startsWith('0')
      ? `+234${value.slice(1)}`
      : value
  }

  /**
   * Get phone number in international format (+234...)
   */
  get value(): string {
    return this._value
  }

  /**
   * Get phone number in local format (0...)
   */
  get local(): string {
    return `0${this._value.slice(4)}`
  }

  /**
   * Get masked phone for display
   */
  get masked(): string {
    return `+234***${this._value.slice(-4)}`
  }

  /**
   * Get the network prefix (e.g., MTN, Airtel, Glo)
   */
  get networkPrefix(): string {
    return this._value.slice(4, 7)
  }

  /**
   * Create a Phone with validation
   */
  static create(value: string): Result<Phone, ValidationError> {
    const cleaned = value.trim().replace(/[\s\-()]/g, '')

    if (!cleaned) {
      return Result.fail(new ValidationError('Phone number is required', 'phone'))
    }

    // Check if it's a valid Nigerian number
    if (!NIGERIAN_LOCAL_REGEX.test(cleaned) && !NIGERIAN_INTL_REGEX.test(cleaned)) {
      return Result.fail(
        new ValidationError(
          'Invalid Nigerian phone number. Must start with 07, 08, or 09',
          'phone'
        )
      )
    }

    return Result.ok(new Phone(cleaned))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: string): Phone {
    return new Phone(value)
  }

  /**
   * Validate format without creating instance
   */
  static isValid(value: string): boolean {
    const cleaned = value.trim().replace(/[\s\-()]/g, '')
    return NIGERIAN_LOCAL_REGEX.test(cleaned) || NIGERIAN_INTL_REGEX.test(cleaned)
  }

  /**
   * Check equality
   */
  equals(other: Phone): boolean {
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
