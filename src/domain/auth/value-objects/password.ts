/**
 * Password Value Object
 *
 * Immutable value object representing a validated password.
 * Validates password strength requirements at construction time.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Password strength requirements
 */
export interface PasswordStrength {
  readonly hasMinLength: boolean
  readonly hasUppercase: boolean
  readonly hasLowercase: boolean
  readonly hasNumber: boolean
  readonly hasSpecialChar: boolean
  readonly score: number
}

const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 128

export class Password {
  private readonly _value: string
  private readonly _isHashed: boolean

  private constructor(value: string, isHashed: boolean) {
    this._value = value
    this._isHashed = isHashed
  }

  /**
   * Get the password value (plaintext or hashed)
   */
  get value(): string {
    return this._value
  }

  /**
   * Check if the password is hashed
   */
  get isHashed(): boolean {
    return this._isHashed
  }

  /**
   * Create a Password value object with validation for plaintext password
   */
  static create(value: string): Result<Password, ValidationError> {
    if (!value) {
      return Result.fail(new ValidationError('Password is required', 'password'))
    }

    if (value.length < MIN_PASSWORD_LENGTH) {
      return Result.fail(
        new ValidationError(
          `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
          'password'
        )
      )
    }

    if (value.length > MAX_PASSWORD_LENGTH) {
      return Result.fail(
        new ValidationError(
          `Password must not exceed ${MAX_PASSWORD_LENGTH} characters`,
          'password'
        )
      )
    }

    const strength = Password.checkStrength(value)

    if (!strength.hasUppercase) {
      return Result.fail(
        new ValidationError('Password must contain at least one uppercase letter', 'password')
      )
    }

    if (!strength.hasLowercase) {
      return Result.fail(
        new ValidationError('Password must contain at least one lowercase letter', 'password')
      )
    }

    if (!strength.hasNumber) {
      return Result.fail(
        new ValidationError('Password must contain at least one number', 'password')
      )
    }

    return Result.ok(new Password(value, false))
  }

  /**
   * Create a Password from an already hashed value (from database)
   */
  static fromHashed(hashedValue: string): Password {
    return new Password(hashedValue, true)
  }

  /**
   * Check password strength without validation errors
   */
  static checkStrength(value: string): PasswordStrength {
    const hasMinLength = value.length >= MIN_PASSWORD_LENGTH
    const hasUppercase = /[A-Z]/.test(value)
    const hasLowercase = /[a-z]/.test(value)
    const hasNumber = /\d/.test(value)
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)

    let score = 0
    if (hasMinLength) score += 1
    if (hasUppercase) score += 1
    if (hasLowercase) score += 1
    if (hasNumber) score += 1
    if (hasSpecialChar) score += 1
    if (value.length >= 12) score += 1
    if (value.length >= 16) score += 1

    return {
      hasMinLength,
      hasUppercase,
      hasLowercase,
      hasNumber,
      hasSpecialChar,
      score,
    }
  }

  /**
   * Check equality with another Password
   */
  equals(other: Password): boolean {
    return this._value === other._value && this._isHashed === other._isHashed
  }

  /**
   * String representation (masked for security)
   */
  toString(): string {
    return this._isHashed ? '[HASHED]' : '[HIDDEN]'
  }
}
