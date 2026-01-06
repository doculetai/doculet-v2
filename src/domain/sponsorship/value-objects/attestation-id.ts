/**
 * AttestationId Value Object
 *
 * Branded type for attestation identifiers.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class AttestationId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'AttestationId'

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

  static generate(): AttestationId {
    return new AttestationId(crypto.randomUUID())
  }

  static fromString(value: string): AttestationId {
    if (!value || typeof value !== 'string') {
      throw new Error('AttestationId must be a non-empty string')
    }
    return new AttestationId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Creates an AttestationId from a trusted source (e.g., database).
   * Skips validation since the value is already known to be valid.
   */
  static fromTrusted(value: string): AttestationId {
    return new AttestationId(value)
  }
}
