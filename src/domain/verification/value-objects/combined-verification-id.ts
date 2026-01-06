/**
 * CombinedVerificationId Value Object
 *
 * Branded type for combined verification identifiers.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class CombinedVerificationId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'CombinedVerificationId'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  equals(other: UniqueId): boolean {
    return this._value === other.value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }

  static generate(): CombinedVerificationId {
    return new CombinedVerificationId(crypto.randomUUID())
  }

  /**
   * Create with validation (returns Result)
   */
  static create(value: string): Result<CombinedVerificationId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(
        new ValidationError('Combined Verification ID is required', 'combinedVerificationId')
      )
    }

    const trimmed = value.trim().toLowerCase()

    if (!UUID_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError(
          'Combined Verification ID must be a valid UUID',
          'combinedVerificationId'
        )
      )
    }

    return Result.ok(new CombinedVerificationId(trimmed))
  }

  static fromString(value: string): CombinedVerificationId {
    if (!value || typeof value !== 'string') {
      throw new Error('CombinedVerificationId must be a non-empty string')
    }
    return new CombinedVerificationId(value)
  }
}

