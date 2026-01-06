/**
 * MonoAccountId Value Object
 *
 * Mono's external account identifier.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export class MonoAccountId {
  private readonly _value: string
  private declare readonly _brand: 'MonoAccountId'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  equals(other: MonoAccountId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }

  static create(value: string): Result<MonoAccountId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Mono account ID is required', 'monoAccountId'))
    }

    // Mono account IDs are typically alphanumeric strings
    if (value.length < 10 || value.length > 50) {
      return Result.fail(new ValidationError('Invalid Mono account ID format', 'monoAccountId'))
    }

    return Result.ok(new MonoAccountId(value))
  }

  static fromString(value: string): MonoAccountId {
    const result = MonoAccountId.create(value)
    if (!Result.isOk(result)) {
      throw new Error(result.error.message)
    }
    return result.value
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    // Mono account IDs are typically alphanumeric strings between 10-50 chars
    return value.length >= 10 && value.length <= 50
  }

  /**
   * Create MonoAccountId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): MonoAccountId {
    return new MonoAccountId(value)
  }
}
