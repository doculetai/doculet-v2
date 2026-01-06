/**
 * Wallet ID Value Object
 *
 * Branded type for credit wallet identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type WalletIdBrand = Brand<string, 'WalletId'>

export class WalletId {
  private readonly _value: WalletIdBrand

  private constructor(value: string) {
    this._value = value as WalletIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<WalletId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('WalletId', 'Invalid UUID format')
      )
    }
    return Result.ok(new WalletId(value))
  }

  static generate(): WalletId {
    return new WalletId(uuidv4())
  }

  /**
   * Create a WalletId from a trusted source (e.g., database).
   * Skips validation for performance when loading from persistence.
   */
  static fromTrusted(value: string): WalletId {
    return new WalletId(value)
  }

  equals(other: WalletId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
