/**
 * Credit Balance Value Object
 *
 * Represents a user's credit balance with available, reserved, and lifetime totals.
 * Ensures balance invariants are maintained.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { CreditAmount } from './credit-amount'

interface CreditBalanceProps {
  available: CreditAmount
  reserved: CreditAmount
  lifetimeEarned: CreditAmount
  lifetimeSpent: CreditAmount
}

export class CreditBalance {
  private readonly _available: CreditAmount
  private readonly _reserved: CreditAmount
  private readonly _lifetimeEarned: CreditAmount
  private readonly _lifetimeSpent: CreditAmount

  private constructor(props: CreditBalanceProps) {
    this._available = props.available
    this._reserved = props.reserved
    this._lifetimeEarned = props.lifetimeEarned
    this._lifetimeSpent = props.lifetimeSpent
  }

  // Getters
  get available(): CreditAmount {
    return this._available
  }

  get reserved(): CreditAmount {
    return this._reserved
  }

  /**
   * Total balance = available + reserved
   */
  get total(): CreditAmount {
    return this._available.add(this._reserved)
  }

  get lifetimeEarned(): CreditAmount {
    return this._lifetimeEarned
  }

  get lifetimeSpent(): CreditAmount {
    return this._lifetimeSpent
  }

  /**
   * Net lifetime balance (earned - spent).
   */
  get lifetimeNet(): CreditAmount {
    const result = this._lifetimeEarned.subtract(this._lifetimeSpent)
    return Result.isOk(result) ? result.value : CreditAmount.zero()
  }

  static create(props: CreditBalanceProps): Result<CreditBalance, ValidationError> {
    // Lifetime earned should be >= lifetime spent
    if (props.lifetimeSpent.isGreaterThan(props.lifetimeEarned)) {
      return Result.fail(
        new ValidationError(
          'CreditBalance',
          'Lifetime spent cannot exceed lifetime earned'
        )
      )
    }

    return Result.ok(new CreditBalance(props))
  }

  /**
   * Create a zero balance.
   */
  static zero(): CreditBalance {
    return new CreditBalance({
      available: CreditAmount.zero(),
      reserved: CreditAmount.zero(),
      lifetimeEarned: CreditAmount.zero(),
      lifetimeSpent: CreditAmount.zero(),
    })
  }

  /**
   * Create with initial balance.
   */
  static withInitialBalance(amount: CreditAmount): CreditBalance {
    return new CreditBalance({
      available: amount,
      reserved: CreditAmount.zero(),
      lifetimeEarned: amount,
      lifetimeSpent: CreditAmount.zero(),
    })
  }

  // Commands (return new immutable balance)

  /**
   * Add credits to available balance.
   */
  addCredits(amount: CreditAmount): CreditBalance {
    return new CreditBalance({
      available: this._available.add(amount),
      reserved: this._reserved,
      lifetimeEarned: this._lifetimeEarned.add(amount),
      lifetimeSpent: this._lifetimeSpent,
    })
  }

  /**
   * Deduct credits from available balance.
   */
  deductCredits(amount: CreditAmount): Result<CreditBalance, ValidationError> {
    const newAvailable = this._available.subtract(amount)
    if (!Result.isOk(newAvailable)) {
      return Result.fail(
        new ValidationError(
          'CreditBalance',
          `Insufficient credits. Available: ${this._available.formattedCredits}, Requested: ${amount.formattedCredits}`
        )
      )
    }

    return Result.ok(
      new CreditBalance({
        available: newAvailable.value,
        reserved: this._reserved,
        lifetimeEarned: this._lifetimeEarned,
        lifetimeSpent: this._lifetimeSpent.add(amount),
      })
    )
  }

  /**
   * Reserve credits (move from available to reserved).
   */
  reserveCredits(amount: CreditAmount): Result<CreditBalance, ValidationError> {
    const newAvailable = this._available.subtract(amount)
    if (!Result.isOk(newAvailable)) {
      return Result.fail(
        new ValidationError(
          'CreditBalance',
          `Cannot reserve: insufficient available credits. Available: ${this._available.formattedCredits}`
        )
      )
    }

    return Result.ok(
      new CreditBalance({
        available: newAvailable.value,
        reserved: this._reserved.add(amount),
        lifetimeEarned: this._lifetimeEarned,
        lifetimeSpent: this._lifetimeSpent,
      })
    )
  }

  /**
   * Complete a reservation (convert reserved to spent).
   */
  completeReservation(amount: CreditAmount): Result<CreditBalance, ValidationError> {
    const newReserved = this._reserved.subtract(amount)
    if (!Result.isOk(newReserved)) {
      return Result.fail(
        new ValidationError(
          'CreditBalance',
          `Cannot complete: insufficient reserved credits. Reserved: ${this._reserved.formattedCredits}`
        )
      )
    }

    return Result.ok(
      new CreditBalance({
        available: this._available,
        reserved: newReserved.value,
        lifetimeEarned: this._lifetimeEarned,
        lifetimeSpent: this._lifetimeSpent.add(amount),
      })
    )
  }

  /**
   * Cancel a reservation (return reserved to available).
   */
  cancelReservation(amount: CreditAmount): Result<CreditBalance, ValidationError> {
    const newReserved = this._reserved.subtract(amount)
    if (!Result.isOk(newReserved)) {
      return Result.fail(
        new ValidationError(
          'CreditBalance',
          `Cannot cancel: reservation amount exceeds reserved credits`
        )
      )
    }

    return Result.ok(
      new CreditBalance({
        available: this._available.add(amount),
        reserved: newReserved.value,
        lifetimeEarned: this._lifetimeEarned,
        lifetimeSpent: this._lifetimeSpent,
      })
    )
  }

  // Queries

  /**
   * Check if user can afford an amount.
   */
  canAfford(amount: CreditAmount): boolean {
    return this._available.isGreaterThanOrEqual(amount)
  }

  /**
   * Check if any credits are reserved.
   */
  hasReservedCredits(): boolean {
    return !this._reserved.isZero()
  }

  /**
   * Check if balance is zero.
   */
  isEmpty(): boolean {
    return this._available.isZero() && this._reserved.isZero()
  }

  equals(other: CreditBalance): boolean {
    return (
      this._available.equals(other._available) &&
      this._reserved.equals(other._reserved) &&
      this._lifetimeEarned.equals(other._lifetimeEarned) &&
      this._lifetimeSpent.equals(other._lifetimeSpent)
    )
  }

  toJSON(): Record<string, unknown> {
    return {
      available: this._available.toJSON(),
      reserved: this._reserved.toJSON(),
      total: this.total.toJSON(),
      lifetimeEarned: this._lifetimeEarned.toJSON(),
      lifetimeSpent: this._lifetimeSpent.toJSON(),
      lifetimeNet: this.lifetimeNet.toJSON(),
    }
  }
}
