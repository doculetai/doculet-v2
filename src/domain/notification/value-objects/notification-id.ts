/**
 * NotificationId Value Object
 *
 * Branded type for notification identifiers.
 * Provides type safety to prevent mixing notification IDs with other string IDs.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class NotificationId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'NotificationId'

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

  static generate(): NotificationId {
    return new NotificationId(crypto.randomUUID())
  }

  static fromString(value: string): NotificationId {
    if (!value || typeof value !== 'string') {
      throw new Error('NotificationId must be a non-empty string')
    }
    return new NotificationId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Create NotificationId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): NotificationId {
    return new NotificationId(value)
  }
}
