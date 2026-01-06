/**
 * Credit Source Value Object
 *
 * Represents the source of credits (purchase, bonus, referral, promotion, refund).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type CreditSource = 'purchase' | 'bonus' | 'referral' | 'promotion' | 'refund' | 'subscription'

const VALID_SOURCES: CreditSource[] = ['purchase', 'bonus', 'referral', 'promotion', 'refund', 'subscription']

export class CreditSourceVO {
  private readonly _value: CreditSource

  private constructor(value: CreditSource) {
    this._value = value
  }

  get value(): CreditSource {
    return this._value
  }

  static create(value: string): Result<CreditSourceVO, ValidationError> {
    if (!VALID_SOURCES.includes(value as CreditSource)) {
      return Result.fail(
        new ValidationError(
          'CreditSource',
          `Invalid credit source. Must be one of: ${VALID_SOURCES.join(', ')}`
        )
      )
    }
    return Result.ok(new CreditSourceVO(value as CreditSource))
  }

  /**
   * Create CreditSourceVO from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): CreditSourceVO {
    return new CreditSourceVO(value as CreditSource)
  }

  static purchase(): CreditSourceVO {
    return new CreditSourceVO('purchase')
  }

  static bonus(): CreditSourceVO {
    return new CreditSourceVO('bonus')
  }

  static referral(): CreditSourceVO {
    return new CreditSourceVO('referral')
  }

  static promotion(): CreditSourceVO {
    return new CreditSourceVO('promotion')
  }

  static refund(): CreditSourceVO {
    return new CreditSourceVO('refund')
  }

  static subscription(): CreditSourceVO {
    return new CreditSourceVO('subscription')
  }

  isPurchase(): boolean {
    return this._value === 'purchase'
  }

  isBonus(): boolean {
    return this._value === 'bonus'
  }

  isReferral(): boolean {
    return this._value === 'referral'
  }

  isPromotion(): boolean {
    return this._value === 'promotion'
  }

  isRefund(): boolean {
    return this._value === 'refund'
  }

  isSubscription(): boolean {
    return this._value === 'subscription'
  }

  equals(other: CreditSourceVO): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}

