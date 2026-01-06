/**
 * InvitationId Value Object
 *
 * Branded type for sponsor invitation identifiers.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class InvitationId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'InvitationId'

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

  static generate(): InvitationId {
    return new InvitationId(crypto.randomUUID())
  }

  static fromString(value: string): InvitationId {
    if (!value || typeof value !== 'string') {
      throw new Error('InvitationId must be a non-empty string')
    }
    return new InvitationId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Creates an InvitationId from a trusted source (e.g., database).
   * Skips validation since the value is already known to be valid.
   */
  static fromTrusted(value: string): InvitationId {
    return new InvitationId(value)
  }
}
