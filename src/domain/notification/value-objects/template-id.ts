/**
 * TemplateId Value Object
 *
 * Reference to a notification template.
 * Templates are stored separately and referenced by ID.
 */

import { type UniqueId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export class TemplateId implements UniqueId {
  private readonly _value: string
  private declare readonly _brand: 'TemplateId'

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

  static create(value: string): Result<TemplateId, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Template ID is required', 'templateId'))
    }

    const trimmed = value.trim()
    if (trimmed.length < 1 || trimmed.length > 100) {
      return Result.fail(
        new ValidationError('Template ID must be between 1 and 100 characters', 'templateId')
      )
    }

    // Template IDs should be lowercase with underscores/hyphens
    if (!/^[a-z][a-z0-9_-]*$/.test(trimmed)) {
      return Result.fail(
        new ValidationError(
          'Template ID must start with a letter and contain only lowercase letters, numbers, underscores, and hyphens',
          'templateId'
        )
      )
    }

    return Result.ok(new TemplateId(trimmed))
  }

  static fromString(value: string): TemplateId {
    if (!value || typeof value !== 'string') {
      throw new Error('TemplateId must be a non-empty string')
    }
    return new TemplateId(value)
  }
}
