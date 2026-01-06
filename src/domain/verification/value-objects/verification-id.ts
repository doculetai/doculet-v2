/**
 * VerificationId Value Object
 *
 * Branded type for verification identifiers.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class VerificationId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'VerificationId'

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

  static generate(): VerificationId {
    return new VerificationId(crypto.randomUUID())
  }

  /**
   * Create with validation (returns Result)
   */
  static create(value: string): Result<VerificationId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Verification ID is required', 'verificationId'))
    }

    const trimmed = value.trim().toLowerCase()

    if (!UUID_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Verification ID must be a valid UUID', 'verificationId')
      )
    }

    return Result.ok(new VerificationId(trimmed))
  }

  static fromString(value: string): VerificationId {
    if (!value || typeof value !== 'string') {
      throw new Error('VerificationId must be a non-empty string')
    }
    return new VerificationId(value)
  }
}
