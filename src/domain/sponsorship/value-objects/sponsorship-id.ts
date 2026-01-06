/**
 * SponsorshipId Value Object
 *
 * Branded type for sponsorship identifiers.
 * Provides type safety to prevent mixing sponsorship IDs with other string IDs.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class SponsorshipId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'SponsorshipId'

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

  static generate(): SponsorshipId {
    return new SponsorshipId(crypto.randomUUID())
  }

  static fromString(value: string): SponsorshipId {
    if (!value || typeof value !== 'string') {
      throw new Error('SponsorshipId must be a non-empty string')
    }
    return new SponsorshipId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Creates a SponsorshipId from a trusted source (e.g., database).
   * Skips validation since the value is already known to be valid.
   */
  static fromTrusted(value: string): SponsorshipId {
    return new SponsorshipId(value)
  }
}
