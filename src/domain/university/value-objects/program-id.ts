/**
 * Program ID Value Object
 *
 * Branded type for university program identifiers.
 */

import { v4 as uuidv4, validate as uuidValidate } from 'uuid'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

declare const brand: unique symbol
type Brand<T, B> = T & { [brand]: B }

export type ProgramIdBrand = Brand<string, 'ProgramId'>

export class ProgramId {
  private readonly _value: ProgramIdBrand

  private constructor(value: string) {
    this._value = value as ProgramIdBrand
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<ProgramId, ValidationError> {
    if (!value || !uuidValidate(value)) {
      return Result.fail(
        new ValidationError('ProgramId', 'Invalid UUID format')
      )
    }
    return Result.ok(new ProgramId(value))
  }

  static generate(): ProgramId {
    return new ProgramId(uuidv4())
  }

  /**
   * Create ProgramId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): ProgramId {
    return new ProgramId(value)
  }

  /**
   * Alias for fromTrusted - create from string value
   */
  static fromString(value: string): ProgramId {
    return new ProgramId(value)
  }

  equals(other: ProgramId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }
}
