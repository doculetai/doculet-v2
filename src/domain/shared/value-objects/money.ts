/**
 * Money Value Object
 *
 * Immutable value object representing monetary amounts.
 * Uses integer cents/kobo internally to avoid floating point issues.
 */

import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

export type Currency = 'NGN' | 'USD' | 'GBP' | 'EUR'

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  NGN: '₦',
  USD: '$',
  GBP: '£',
  EUR: '€',
}

export const CURRENCY_NAMES: Record<Currency, string> = {
  NGN: 'Nigerian Naira',
  USD: 'US Dollar',
  GBP: 'British Pound',
  EUR: 'Euro',
}

export class Money {
  /**
   * Amount in smallest unit (cents/kobo)
   */
  private readonly _amountInSmallestUnit: number

  /**
   * Currency code
   */
  private readonly _currency: Currency

  private constructor(amountInSmallestUnit: number, currency: Currency) {
    this._amountInSmallestUnit = amountInSmallestUnit
    this._currency = currency
  }

  /**
   * Get amount in smallest unit (cents/kobo)
   */
  get amountInSmallestUnit(): number {
    return this._amountInSmallestUnit
  }

  /**
   * Get amount as decimal (for display)
   */
  get amount(): number {
    return this._amountInSmallestUnit / 100
  }

  /**
   * Get currency code
   */
  get currency(): Currency {
    return this._currency
  }

  /**
   * Get currency symbol
   */
  get symbol(): string {
    return CURRENCY_SYMBOLS[this._currency]
  }

  /**
   * Create Money from decimal amount
   */
  static fromAmount(
    amount: number,
    currency: Currency
  ): Result<Money, ValidationError> {
    if (!Number.isFinite(amount)) {
      return Result.fail(new ValidationError('Invalid amount', 'amount'))
    }

    if (amount < 0) {
      return Result.fail(new ValidationError('Amount cannot be negative', 'amount'))
    }

    // Convert to smallest unit (kobo/cents)
    const smallestUnit = Math.round(amount * 100)

    return Result.ok(new Money(smallestUnit, currency))
  }

  /**
   * Create Money from smallest unit (kobo/cents)
   */
  static fromSmallestUnit(
    amountInSmallestUnit: number,
    currency: Currency
  ): Result<Money, ValidationError> {
    if (!Number.isInteger(amountInSmallestUnit)) {
      return Result.fail(
        new ValidationError('Amount in smallest unit must be an integer', 'amount')
      )
    }

    if (amountInSmallestUnit < 0) {
      return Result.fail(new ValidationError('Amount cannot be negative', 'amount'))
    }

    return Result.ok(new Money(amountInSmallestUnit, currency))
  }

  /**
   * Create zero amount
   */
  static zero(currency: Currency): Money {
    return new Money(0, currency)
  }

  /**
   * Add two Money values (must be same currency)
   */
  add(other: Money): Result<Money, ValidationError> {
    if (this._currency !== other._currency) {
      return Result.fail(
        new ValidationError(
          `Cannot add different currencies: ${this._currency} and ${other._currency}`,
          'currency'
        )
      )
    }

    return Result.ok(
      new Money(this._amountInSmallestUnit + other._amountInSmallestUnit, this._currency)
    )
  }

  /**
   * Subtract Money value (must be same currency)
   */
  subtract(other: Money): Result<Money, ValidationError> {
    if (this._currency !== other._currency) {
      return Result.fail(
        new ValidationError(
          `Cannot subtract different currencies: ${this._currency} and ${other._currency}`,
          'currency'
        )
      )
    }

    const result = this._amountInSmallestUnit - other._amountInSmallestUnit

    if (result < 0) {
      return Result.fail(
        new ValidationError('Subtraction would result in negative amount', 'amount')
      )
    }

    return Result.ok(new Money(result, this._currency))
  }

  /**
   * Multiply by a factor
   */
  multiply(factor: number): Result<Money, ValidationError> {
    if (!Number.isFinite(factor) || factor < 0) {
      return Result.fail(new ValidationError('Invalid multiplication factor', 'factor'))
    }

    return Result.ok(
      new Money(Math.round(this._amountInSmallestUnit * factor), this._currency)
    )
  }

  /**
   * Check if greater than another amount
   */
  isGreaterThan(other: Money): boolean {
    if (this._currency !== other._currency) {
      throw new Error('Cannot compare different currencies')
    }
    return this._amountInSmallestUnit > other._amountInSmallestUnit
  }

  /**
   * Check if less than another amount
   */
  isLessThan(other: Money): boolean {
    if (this._currency !== other._currency) {
      throw new Error('Cannot compare different currencies')
    }
    return this._amountInSmallestUnit < other._amountInSmallestUnit
  }

  /**
   * Check equality
   */
  equals(other: Money): boolean {
    return (
      this._amountInSmallestUnit === other._amountInSmallestUnit &&
      this._currency === other._currency
    )
  }

  /**
   * Check if zero
   */
  isZero(): boolean {
    return this._amountInSmallestUnit === 0
  }

  /**
   * Format for display
   */
  format(options?: { showCurrency?: boolean }): string {
    const formatted = new Intl.NumberFormat('en-NG', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(this.amount)

    if (options?.showCurrency) {
      return `${this.symbol}${formatted} ${this._currency}`
    }

    return `${this.symbol}${formatted}`
  }

  /**
   * String representation
   */
  toString(): string {
    return this.format()
  }

  /**
   * JSON serialization
   */
  toJSON(): { amount: number; currency: Currency; amountInSmallestUnit: number } {
    return {
      amount: this.amount,
      currency: this._currency,
      amountInSmallestUnit: this._amountInSmallestUnit,
    }
  }
}
