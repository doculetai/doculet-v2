/**
 * BankStatementId Value Object
 *
 * Internal identifier for bank statements in our system.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'

export class BankStatementId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'BankStatementId'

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

  static generate(): BankStatementId {
    return new BankStatementId(crypto.randomUUID())
  }

  static fromString(value: string): BankStatementId {
    if (!value || typeof value !== 'string') {
      throw new Error('BankStatementId must be a non-empty string')
    }
    return new BankStatementId(value)
  }

  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
  }

  /**
   * Create BankStatementId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): BankStatementId {
    return new BankStatementId(value)
  }
}
