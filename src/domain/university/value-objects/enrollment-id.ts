/**
 * Enrollment ID Value Object
 *
 * Branded type for student enrollment identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type EnrollmentIdBrand = Brand<string, 'EnrollmentId'>

export class EnrollmentId {
  private readonly _value: EnrollmentIdBrand

  private constructor(value: string) {
    this._value = value as EnrollmentIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<EnrollmentId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('EnrollmentId', 'Invalid UUID format')
      )
    }
    return Result.ok(new EnrollmentId(value))
  }

  static generate(): EnrollmentId {
    return new EnrollmentId(uuidv4())
  }

  /**
   * Create EnrollmentId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): EnrollmentId {
    return new EnrollmentId(value)
  }

  /**
   * Alias for fromTrusted - create from string value
   */
  static fromString(value: string): EnrollmentId {
    return new EnrollmentId(value)
  }

  equals(other: EnrollmentId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
