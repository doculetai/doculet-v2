/**
 * Credit Amount Value Object
 *
 * Represents a non-negative credit amount in kobo (Nigerian currency smallest unit).
 * Ensures credits are always positive and supports arithmetic operations.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export class CreditAmount {
  private readonly _kobo: number

  private constructor(kobo: number) {
    this._kobo = kobo
  }

  /**
   * Get the amount in kobo (smallest unit).
   */
  get kobo(): number {
    return this._kobo
  }

  /**
   * Get the amount in Naira.
   */
  get naira(): number {
    return this._kobo / 100
  }

  /**
   * Get formatted Naira string.
   */
  get formattedNaira(): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(this.naira)
  }

  /**
   * Get formatted credit units (for display).
   * 1 credit = 100 kobo = 1 NGN
   */
  get credits(): number {
    return this._kobo / 100
  }

  get formattedCredits(): string {
    const credits = this.credits
    return credits === 1 ? '1 credit' : `${credits.toLocaleString()} credits`
  }

  static create(kobo: number): Result<CreditAmount, ValidationError> {
    if (kobo < 0) {
      return Result.fail(
        new ValidationError('CreditAmount', 'Credit amount cannot be negative')
      )
    }

    if (!Number.isInteger(kobo)) {
      return Result.fail(
        new ValidationError('CreditAmount', 'Credit amount must be a whole number (in kobo)')
      )
    }

    return Result.ok(new CreditAmount(kobo))
  }

  /**
   * Create from Naira amount.
   */
  static fromNaira(naira: number): Result<CreditAmount, ValidationError> {
    if (naira < 0) {
      return Result.fail(
        new ValidationError('CreditAmount', 'Credit amount cannot be negative')
      )
    }

    const kobo = Math.round(naira * 100)
    return CreditAmount.create(kobo)
  }

  /**
   * Create from credit units (1 credit = 1 NGN = 100 kobo).
   */
  static fromCredits(credits: number): Result<CreditAmount, ValidationError> {
    return CreditAmount.fromNaira(credits)
  }

  /**
   * Zero credits.
   */
  static zero(): CreditAmount {
    return new CreditAmount(0)
  }

  /**
   * Check if this amount is zero.
   */
  isZero(): boolean {
    return this._kobo === 0
  }

  /**
   * Check if this amount is greater than another.
   */
  isGreaterThan(other: CreditAmount): boolean {
    return this._kobo > other._kobo
  }

  /**
   * Check if this amount is greater than or equal to another.
   */
  isGreaterThanOrEqual(other: CreditAmount): boolean {
    return this._kobo >= other._kobo
  }

  /**
   * Check if this amount is less than another.
   */
  isLessThan(other: CreditAmount): boolean {
    return this._kobo < other._kobo
  }

  /**
   * Add another credit amount.
   */
  add(other: CreditAmount): CreditAmount {
    return new CreditAmount(this._kobo + other._kobo)
  }

  /**
   * Subtract another credit amount.
   * Returns Result because it can fail if result would be negative.
   */
  subtract(other: CreditAmount): Result<CreditAmount, ValidationError> {
    if (other._kobo > this._kobo) {
      return Result.fail(
        new ValidationError(
          'CreditAmount',
          `Cannot subtract ${other.formattedCredits} from ${this.formattedCredits}: insufficient credits`
        )
      )
    }
    return Result.ok(new CreditAmount(this._kobo - other._kobo))
  }

  /**
   * Multiply by a factor.
   */
  multiply(factor: number): CreditAmount {
    if (factor < 0) {
      throw new Error('Cannot multiply by negative factor')
    }
    return new CreditAmount(Math.round(this._kobo * factor))
  }

  equals(other: CreditAmount): boolean {
    return this._kobo === other._kobo
  }

  toString(): string {
    return this.formattedCredits
  }

  toJSON(): { kobo: number; naira: number; credits: number; formatted: string } {
    return {
      kobo: this._kobo,
      naira: this.naira,
      credits: this.credits,
      formatted: this.formattedCredits,
    }
  }
}
