/**
 * Email Value Object
 *
 * Validated email address with domain extraction.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

// RFC 5322 compliant email regex (simplified)
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/

export class Email {
  private readonly _value: string

  private constructor(value: string) {
    this._value = value.toLowerCase()
  }

  get value(): string {
    return this._value
  }

  /**
   * Get the domain part of the email
   */
  get domain(): string {
    return this._value.split('@')[1] ?? ''
  }

  /**
   * Get the local part (before @)
   */
  get localPart(): string {
    return this._value.split('@')[0] ?? ''
  }

  /**
   * Check if email is from an educational domain
   */
  get isEducational(): boolean {
    const eduDomains = ['.edu', '.edu.ng', '.ac.uk', '.ac.za', '.edu.au']
    return eduDomains.some(suffix => this.domain.endsWith(suffix))
  }

  /**
   * Create an Email with validation
   */
  static create(value: string): Result<Email, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Email is required', 'email'))
    }

    const trimmed = value.trim()

    if (trimmed.length > 254) {
      return Result.fail(
        new ValidationError('Email cannot exceed 254 characters', 'email')
      )
    }

    if (!EMAIL_REGEX.test(trimmed)) {
      return Result.fail(
        new ValidationError('Invalid email format', 'email')
      )
    }

    // Additional validations
    const [localPart, domain] = trimmed.split('@')

    if (!localPart || localPart.length > 64) {
      return Result.fail(
        new ValidationError('Email local part cannot exceed 64 characters', 'email')
      )
    }

    if (!domain || domain.length < 2) {
      return Result.fail(
        new ValidationError('Invalid email domain', 'email')
      )
    }

    return Result.ok(new Email(trimmed))
  }

  /**
   * Create from trusted source (e.g., Supabase Auth)
   */
  static fromTrusted(value: string): Email {
    return new Email(value.toLowerCase())
  }

  /**
   * Mask the email for privacy (e.g., j***@gmail.com)
   */
  masked(): string {
    const local = this.localPart
    if (local.length <= 2) {
      return `${local[0]}***@${this.domain}`
    }
    return `${local[0]}***${local[local.length - 1]}@${this.domain}`
  }

  equals(other: Email): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
