/**
 * IdentityVerificationId Value Object
 *
 * Strongly-typed identifier for IdentityVerification aggregate.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class IdentityVerificationId {
  private readonly _value: string
  declare readonly __brand: 'IdentityVerificationId'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  static create(value: string): Result<IdentityVerificationId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(
        new ValidationError('Identity verification ID is required', 'identityVerificationId')
      )
    }

    const trimmed = value.trim().toLowerCase()

    if (!UUID_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Identity verification ID must be a valid UUID', 'identityVerificationId')
      )
    }

    return Result.ok(new IdentityVerificationId(trimmed))
  }

  static generate(): IdentityVerificationId {
    return new IdentityVerificationId(crypto.randomUUID())
  }

  static fromTrusted(value: string): IdentityVerificationId {
    return new IdentityVerificationId(value)
  }

  equals(other: IdentityVerificationId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
