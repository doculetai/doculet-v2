/**
 * Credit ID Value Object
 *
 * Composite format: userId-timestamp-sequence
 * This allows for easier tracking and ensures uniqueness per user.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type CreditIdBrand = Brand<string, 'CreditId'>

export class CreditId {
  private readonly _value: CreditIdBrand

  private constructor(value: string) {
    this._value = value as CreditIdBrand
  }

  get value(): string {
    return this._value
  }

  /**
   * Generate a composite Credit ID: userId-timestamp-sequence
   */
  static generate(userId: string): CreditId {
    const timestamp = Date.now()
    const sequence = Math.floor(Math.random() * 1000).toString().padStart(3, '0')
    const creditId = `${userId}-${timestamp}-${sequence}`
    return new CreditId(creditId)
  }

  /**
   * Create CreditId from string (with validation)
   */
  static create(value: string): Result<CreditId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(
        new ValidationError('CreditId', 'Credit ID must be a non-empty string')
      )
    }

    // Validate format: userId-timestamp-sequence
    const parts = value.split('-')
    if (parts.length < 3) {
      return Result.fail(
        new ValidationError('CreditId', 'Invalid Credit ID format. Expected: userId-timestamp-sequence')
      )
    }

    return Result.ok(new CreditId(value))
  }

  /**
   * Create CreditId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): CreditId {
    return new CreditId(value)
  }

  equals(other: CreditId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}

