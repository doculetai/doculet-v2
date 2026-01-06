/**
 * MaskedAccountNumber Value Object
 *
 * Safely stores a masked bank account number (e.g., ****1234).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export class MaskedAccountNumber {
  private readonly _value: string
  private readonly _lastFour: string

  private constructor(value: string, lastFour: string) {
    this._value = value
    this._lastFour = lastFour
  }

  get value(): string {
    return this._value
  }

  get lastFour(): string {
    return this._lastFour
  }

  get display(): string {
    return `****${this._lastFour}`
  }

  /**
   * Create from full account number (will be masked)
   */
  static fromFullNumber(accountNumber: string): Result<MaskedAccountNumber, ValidationError> {
    if (!accountNumber || typeof accountNumber !== 'string') {
      return Result.fail(new ValidationError('Account number is required', 'accountNumber'))
    }

    const cleaned = accountNumber.replace(/\D/g, '')

    if (cleaned.length < 4) {
      return Result.fail(
        new ValidationError('Account number must have at least 4 digits', 'accountNumber')
      )
    }

    const lastFour = cleaned.slice(-4)
    const masked = `****${lastFour}`

    return Result.ok(new MaskedAccountNumber(masked, lastFour))
  }

  /**
   * Create from already masked value (from database)
   */
  static fromMasked(masked: string): Result<MaskedAccountNumber, ValidationError> {
    if (!masked || typeof masked !== 'string') {
      return Result.fail(new ValidationError('Masked number is required', 'accountNumber'))
    }

    // Extract last 4 digits
    const match = masked.match(/\d{4}$/)
    if (!match) {
      return Result.fail(
        new ValidationError('Masked number must end with 4 digits', 'accountNumber')
      )
    }

    const lastFour = match[0]

    return Result.ok(new MaskedAccountNumber(masked, lastFour))
  }

  /**
   * Alias for fromMasked - create from existing masked value (from database)
   */
  static create(masked: string): Result<MaskedAccountNumber, ValidationError> {
    return MaskedAccountNumber.fromMasked(masked)
  }

  equals(other: MaskedAccountNumber): boolean {
    return this._lastFour === other._lastFour
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
