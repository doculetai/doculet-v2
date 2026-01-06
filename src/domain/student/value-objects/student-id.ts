/**
 * StudentId Value Object
 *
 * Strongly-typed identifier for Student aggregate.
 * Uses UUID format for unique identification.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class StudentId {
  private readonly _value: string
  // Type brand for nominal typing (prevents mixing with other ID types)
  declare readonly __brand: 'StudentId'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  /**
   * Create a StudentId from an existing UUID
   */
  static create(value: string): Result<StudentId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Student ID is required', 'studentId'))
    }

    const trimmed = value.trim().toLowerCase()

    if (!UUID_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Student ID must be a valid UUID', 'studentId')
      )
    }

    return Result.ok(new StudentId(trimmed))
  }

  /**
   * Create from existing trusted value (from database)
   */
  static fromTrusted(value: string): StudentId {
    return new StudentId(value)
  }

  equals(other: StudentId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
