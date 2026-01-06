/**
 * Credit Package ID Value Object
 *
 * Branded type for credit package identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type CreditPackageIdBrand = Brand<string, 'CreditPackageId'>

export class CreditPackageId {
  private readonly _value: CreditPackageIdBrand

  private constructor(value: string) {
    this._value = value as CreditPackageIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<CreditPackageId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('CreditPackageId', 'Invalid UUID format')
      )
    }
    return Result.ok(new CreditPackageId(value))
  }

  static generate(): CreditPackageId {
    return new CreditPackageId(uuidv4())
  }

  /**
   * Create CreditPackageId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): CreditPackageId {
    return new CreditPackageId(value)
  }

  equals(other: CreditPackageId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}

