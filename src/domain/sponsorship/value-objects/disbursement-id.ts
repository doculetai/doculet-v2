/**
 * DisbursementId Value Object
 *
 * Branded type for disbursement identifiers.
 * Provides type safety to prevent mixing disbursement IDs with other string IDs.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class DisbursementId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'DisbursementId'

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

  static generate(): DisbursementId {
    return new DisbursementId(crypto.randomUUID())
  }

  static fromString(value: string): DisbursementId {
    if (!value || typeof value !== 'string') {
      throw new Error('DisbursementId must be a non-empty string')
    }
    return new DisbursementId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Creates a DisbursementId from a trusted source (e.g., database).
   * Skips validation since the value is already known to be valid.
   */
  static fromTrusted(value: string): DisbursementId {
    return new DisbursementId(value)
  }
}
