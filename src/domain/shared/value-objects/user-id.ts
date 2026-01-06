/**
 * UserId Value Object
 *
 * Branded type for user identifiers.
 * Provides type safety to prevent mixing user IDs with other string IDs.
 */

import { type UniqueId } from '../entities/entity'
import { Result } from '../types/result'
import { ValidationError } from '../errors/domain-errors'

export class UserId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'UserId'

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

  /**
   * Create a new UserId (for new users)
   */
  static generate(): UserId {
    return new UserId(crypto.randomUUID())
  }

  /**
   * Create UserId from existing string (from database)
   */
  static fromString(value: string): UserId {
    if (!value || typeof value !== 'string') {
      throw new Error('UserId must be a non-empty string')
    }
    return new UserId(value)
  }

  /**
   * Type guard to check if a value is a valid UserId format
   */
  static isValid(value: unknown): value is string {
    if (typeof value !== 'string') return false
    // UUID v4 format
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  }

  /**
   * Create UserId with validation (Result pattern)
   */
  static create(value: string): Result<UserId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('UserId must be a non-empty string'))
    }
    if (!UserId.isValid(value)) {
      return Result.fail(new ValidationError('UserId must be a valid UUID format'))
    }
    return Result.ok(new UserId(value))
  }

  /**
   * Create UserId from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): UserId {
    return new UserId(value)
  }
}
