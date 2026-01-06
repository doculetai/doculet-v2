/**
 * Security Configuration Value Object
 *
 * Value object for security-related platform settings.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export interface SecurityConfigProps {
  requireEmailVerification: boolean
  sessionTimeoutHours: number
  maxLoginAttempts: number
  passwordMinLength: number
  require2FAForAdmins: boolean
}

export class SecurityConfig {
  private constructor(
    public readonly requireEmailVerification: boolean,
    public readonly sessionTimeoutHours: number,
    public readonly maxLoginAttempts: number,
    public readonly passwordMinLength: number,
    public readonly require2FAForAdmins: boolean
  ) {}

  static create(props: SecurityConfigProps): Result<SecurityConfig, ValidationError> {
    // Validate session timeout
    if (props.sessionTimeoutHours < 1 || props.sessionTimeoutHours > 168) {
      return Result.fail(
        new ValidationError('Session timeout must be between 1 and 168 hours (1 week)')
      )
    }

    // Validate max login attempts
    if (props.maxLoginAttempts < 3 || props.maxLoginAttempts > 10) {
      return Result.fail(
        new ValidationError('Max login attempts must be between 3 and 10')
      )
    }

    // Validate password min length
    if (props.passwordMinLength < 8 || props.passwordMinLength > 128) {
      return Result.fail(
        new ValidationError('Password minimum length must be between 8 and 128 characters')
      )
    }

    return Result.ok(
      new SecurityConfig(
        props.requireEmailVerification,
        props.sessionTimeoutHours,
        props.maxLoginAttempts,
        props.passwordMinLength,
        props.require2FAForAdmins
      )
    )
  }

  static fromJSON(data: unknown): Result<SecurityConfig, ValidationError> {
    if (!data || typeof data !== 'object') {
      return Result.fail(new ValidationError('Invalid security config data'))
    }

    const props = data as Partial<SecurityConfigProps>

    return SecurityConfig.create({
      requireEmailVerification: props.requireEmailVerification ?? true,
      sessionTimeoutHours: props.sessionTimeoutHours ?? 24,
      maxLoginAttempts: props.maxLoginAttempts ?? 5,
      passwordMinLength: props.passwordMinLength ?? 12,
      require2FAForAdmins: props.require2FAForAdmins ?? false,
    })
  }

  toJSON(): SecurityConfigProps {
    return {
      requireEmailVerification: this.requireEmailVerification,
      sessionTimeoutHours: this.sessionTimeoutHours,
      maxLoginAttempts: this.maxLoginAttempts,
      passwordMinLength: this.passwordMinLength,
      require2FAForAdmins: this.require2FAForAdmins,
    }
  }

  equals(other: SecurityConfig): boolean {
    return (
      this.requireEmailVerification === other.requireEmailVerification &&
      this.sessionTimeoutHours === other.sessionTimeoutHours &&
      this.maxLoginAttempts === other.maxLoginAttempts &&
      this.passwordMinLength === other.passwordMinLength &&
      this.require2FAForAdmins === other.require2FAForAdmins
    )
  }
}

