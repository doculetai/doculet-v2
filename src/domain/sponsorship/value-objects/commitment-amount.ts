/**
 * CommitmentAmount Value Object
 *
 * Represents a sponsor's financial commitment amount.
 * Always stored in USD cents for precision.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const MIN_COMMITMENT_CENTS = 100 // $1 minimum
const MAX_COMMITMENT_CENTS = 100_000_000 // $1M maximum

export class CommitmentAmount {
  private readonly _cents: number
  private readonly _currency: string

  private constructor(cents: number, currency: string = 'USD') {
    this._cents = cents
    this._currency = currency
  }

  get cents(): number {
    return this._cents
  }

  get dollars(): number {
    return this._cents / 100
  }

  get currency(): string {
    return this._currency
  }

  /**
   * Format as currency string
   */
  format(locale: string = 'en-US'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: this._currency,
    }).format(this.dollars)
  }

  /**
   * Create from cents
   */
  static fromCents(cents: number): Result<CommitmentAmount, ValidationError> {
    if (!Number.isInteger(cents)) {
      return Result.fail(new ValidationError('Amount must be a whole number of cents', 'amount'))
    }

    if (cents < MIN_COMMITMENT_CENTS) {
      return Result.fail(
        new ValidationError(
          `Commitment must be at least $${MIN_COMMITMENT_CENTS / 100}`,
          'amount'
        )
      )
    }

    if (cents > MAX_COMMITMENT_CENTS) {
      return Result.fail(
        new ValidationError(
          `Commitment cannot exceed $${MAX_COMMITMENT_CENTS / 100}`,
          'amount'
        )
      )
    }

    return Result.ok(new CommitmentAmount(cents))
  }

  /**
   * Create from dollars
   */
  static fromDollars(dollars: number): Result<CommitmentAmount, ValidationError> {
    if (typeof dollars !== 'number' || isNaN(dollars)) {
      return Result.fail(new ValidationError('Amount must be a valid number', 'amount'))
    }

    const cents = Math.round(dollars * 100)
    return CommitmentAmount.fromCents(cents)
  }

  /**
   * Create zero commitment
   */
  static zero(): CommitmentAmount {
    return new CommitmentAmount(0)
  }

  /**
   * Create from cents with optional currency
   */
  static create(cents: number, currency: 'NGN' | 'USD' | 'GBP' | 'EUR' = 'USD'): Result<CommitmentAmount, ValidationError> {
    if (!Number.isInteger(cents)) {
      return Result.fail(new ValidationError('Amount must be a whole number of cents', 'amount'))
    }

    if (cents < 0) {
      return Result.fail(new ValidationError('Amount cannot be negative', 'amount'))
    }

    if (cents > MAX_COMMITMENT_CENTS) {
      return Result.fail(
        new ValidationError(
          `Commitment cannot exceed $${MAX_COMMITMENT_CENTS / 100}`,
          'amount'
        )
      )
    }

    return Result.ok(new CommitmentAmount(cents, currency))
  }

  /**
   * Check if this is a zero commitment
   */
  isZero(): boolean {
    return this._cents === 0
  }

  /**
   * Add two commitments
   */
  add(other: CommitmentAmount): Result<CommitmentAmount, ValidationError> {
    return CommitmentAmount.fromCents(this._cents + other._cents)
  }

  /**
   * Check if this amount is greater than another
   */
  isGreaterThan(other: CommitmentAmount): boolean {
    return this._cents > other._cents
  }

  /**
   * Check if this amount meets a requirement
   */
  meetsRequirement(required: CommitmentAmount): boolean {
    return this._cents >= required._cents
  }

  equals(other: CommitmentAmount): boolean {
    return this._cents === other._cents && this._currency === other._currency
  }

  toJSON(): { cents: number; currency: string; formatted: string } {
    return {
      cents: this._cents,
      currency: this._currency,
      formatted: this.format(),
    }
  }
}
