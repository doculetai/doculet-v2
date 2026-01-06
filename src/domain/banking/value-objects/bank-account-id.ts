/**
 * BankAccountId Value Object
 *
 * Internal identifier for bank accounts in our system.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class BankAccountId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'BankAccountId'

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

  static generate(): BankAccountId {
    return new BankAccountId(crypto.randomUUID())
  }

  static fromString(value: string): BankAccountId {
    if (!value || typeof value !== 'string') {
      throw new Error('BankAccountId must be a non-empty string')
    }
    return new BankAccountId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Create BankAccountId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): BankAccountId {
    return new BankAccountId(value)
  }
}
