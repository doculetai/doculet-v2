/**
 * Credit Status Value Object
 *
 * Represents the status of a credit (active, consumed, expired, cancelled).
 * Enforces valid state transitions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export type CreditStatus = 'pending' | 'active' | 'consumed' | 'used' | 'expired' | 'cancelled'

const VALID_STATUS_TRANSITIONS: Record<CreditStatus, CreditStatus[]> = {
  pending: ['active', 'cancelled'], // Can activate or cancel
  active: ['consumed', 'used', 'expired', 'cancelled'],
  consumed: [], // Terminal (alias for used)
  used: [], // Terminal
  expired: [], // Terminal
  cancelled: [], // Terminal
}

const VALID_STATUSES: CreditStatus[] = ['pending', 'active', 'consumed', 'used', 'expired', 'cancelled']

export class CreditStatusVO {
  private readonly _value: CreditStatus

  private constructor(value: CreditStatus) {
    this._value = value
  }

  get value(): CreditStatus {
    return this._value
  }

  static create(value: string): Result<CreditStatusVO, ValidationError> {
    if (!VALID_STATUSES.includes(value as CreditStatus)) {
      return Result.fail(
        new ValidationError(
          'CreditStatus',
          `Invalid credit status. Must be one of: ${VALID_STATUSES.join(', ')}`
        )
      )
    }
    return Result.ok(new CreditStatusVO(value as CreditStatus))
  }

  /**
   * Create CreditStatusVO from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): CreditStatusVO {
    return new CreditStatusVO(value as CreditStatus)
  }

  static pending(): CreditStatusVO {
    return new CreditStatusVO('pending')
  }

  static active(): CreditStatusVO {
    return new CreditStatusVO('active')
  }

  static consumed(): CreditStatusVO {
    return new CreditStatusVO('consumed')
  }

  static used(): CreditStatusVO {
    return new CreditStatusVO('used')
  }

  static expired(): CreditStatusVO {
    return new CreditStatusVO('expired')
  }

  static cancelled(): CreditStatusVO {
    return new CreditStatusVO('cancelled')
  }

  /**
   * Check if transition to new status is valid
   */
  canTransitionTo(newStatus: CreditStatus): boolean {
    return VALID_STATUS_TRANSITIONS[this._value].includes(newStatus)
  }

  /**
   * Transition to new status (returns new instance if valid)
   */
  transitionTo(newStatus: CreditStatus): Result<CreditStatusVO, InvalidStateTransitionError> {
    if (!this.canTransitionTo(newStatus)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          newStatus,
          `Cannot transition from ${this._value} to ${newStatus}. Valid transitions: ${VALID_STATUS_TRANSITIONS[this._value].join(', ') || 'none'}`
        )
      )
    }
    return Result.ok(new CreditStatusVO(newStatus))
  }

  isPending(): boolean {
    return this._value === 'pending'
  }

  isActive(): boolean {
    return this._value === 'active'
  }

  isConsumed(): boolean {
    return this._value === 'consumed'
  }

  isUsed(): boolean {
    return this._value === 'used' || this._value === 'consumed'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  isCancelled(): boolean {
    return this._value === 'cancelled'
  }

  isTerminal(): boolean {
    return this._value === 'consumed' || this._value === 'used' || this._value === 'expired' || this._value === 'cancelled'
  }

  equals(other: CreditStatusVO): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}

