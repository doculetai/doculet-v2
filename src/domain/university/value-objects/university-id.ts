/**
 * University ID Value Object
 *
 * Branded type for university identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type UniversityIdBrand = Brand<string, 'UniversityId'>

export class UniversityId {
  private readonly _value: UniversityIdBrand

  private constructor(value: string) {
    this._value = value as UniversityIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<UniversityId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('UniversityId', 'Invalid UUID format')
      )
    }
    return Result.ok(new UniversityId(value))
  }

  static generate(): UniversityId {
    return new UniversityId(uuidv4())
  }

  /**
   * Create UniversityId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): UniversityId {
    return new UniversityId(value)
  }

  /**
   * Alias for fromTrusted - create from string value
   */
  static fromString(value: string): UniversityId {
    return new UniversityId(value)
  }

  equals(other: UniversityId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
