/**
 * Application ID Value Object
 *
 * Branded type for university application identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type ApplicationIdBrand = Brand<string, 'ApplicationId'>

export class ApplicationId {
  private readonly _value: ApplicationIdBrand

  private constructor(value: string) {
    this._value = value as ApplicationIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<ApplicationId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('ApplicationId', 'Invalid UUID format')
      )
    }
    return Result.ok(new ApplicationId(value))
  }

  static generate(): ApplicationId {
    return new ApplicationId(uuidv4())
  }

  /**
   * Create ApplicationId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): ApplicationId {
    return new ApplicationId(value)
  }

  /**
   * Alias for fromTrusted - create from string value
   */
  static fromString(value: string): ApplicationId {
    return new ApplicationId(value)
  }

  equals(other: ApplicationId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
