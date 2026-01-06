/**
 * Transaction ID Value Object
 *
 * Branded type for credit transaction identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type TransactionIdBrand = Brand<string, 'TransactionId'>

export class TransactionId {
  private readonly _value: TransactionIdBrand

  private constructor(value: string) {
    this._value = value as TransactionIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<TransactionId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('TransactionId', 'Invalid UUID format')
      )
    }
    return Result.ok(new TransactionId(value))
  }

  static generate(): TransactionId {
    return new TransactionId(uuidv4())
  }

  /**
   * Create a TransactionId from a trusted source (e.g., database).
   * Skips validation for performance when loading from persistence.
   */
  static fromTrusted(value: string): TransactionId {
    return new TransactionId(value)
  }

  equals(other: TransactionId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
