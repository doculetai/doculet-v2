/**
 * DocumentId Value Object
 *
 * Strongly-typed identifier for Document aggregate.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export class DocumentId {
  private readonly _value: string
  // Type brand for nominal typing (prevents mixing with other ID types)
  declare readonly __brand: 'DocumentId'

  private constructor(value: string) {
    this._value = value
  }

  get value(): string {
    return this._value
  }

  /**
   * Create a DocumentId from an existing UUID
   */
  static create(value: string): Result<DocumentId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Document ID is required', 'documentId'))
    }

    const trimmed = value.trim().toLowerCase()

    if (!UUID_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Document ID must be a valid UUID', 'documentId')
      )
    }

    return Result.ok(new DocumentId(trimmed))
  }

  /**
   * Generate a new DocumentId
   */
  static generate(): DocumentId {
    return new DocumentId(crypto.randomUUID())
  }

  /**
   * Create from existing trusted value (use with caution)
   */
  static fromTrusted(value: string): DocumentId {
    return new DocumentId(value)
  }

  /**
   * Create DocumentId from existing string (from database or trusted source)
   * Throws if value is empty - for use when ID is known to be valid
   */
  static fromString(value: string): DocumentId {
    if (!value || typeof value !== 'string') {
      throw new Error('DocumentId must be a non-empty string')
    }
    return new DocumentId(value.trim().toLowerCase())
  }

  equals(other: DocumentId): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
