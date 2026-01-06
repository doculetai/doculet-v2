/**
 * LoginAttempt Entity
 *
 * Tracks login attempts for rate limiting and security monitoring.
 */

import { Entity, EntityId } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export type LoginAttemptStatus = 'success' | 'failed' | 'blocked'

export interface LoginAttemptProps {
  readonly userId?: string
  readonly email: string
  readonly ipAddress: string
  readonly userAgent?: string
  readonly status: LoginAttemptStatus
  readonly failureReason?: string
  readonly attemptedAt: Date
}

export class LoginAttempt extends Entity<EntityId> {
  private readonly _userId?: string
  private readonly _email: string
  private readonly _ipAddress: string
  private readonly _userAgent?: string
  private readonly _status: LoginAttemptStatus
  private readonly _failureReason?: string
  private readonly _attemptedAt: Date

  private constructor(id: EntityId, props: LoginAttemptProps) {
    super(id)
    this._userId = props.userId
    this._email = props.email
    this._ipAddress = props.ipAddress
    this._userAgent = props.userAgent
    this._status = props.status
    this._failureReason = props.failureReason
    this._attemptedAt = props.attemptedAt
  }

  /**
   * Get user ID (if known)
   */
  get userId(): string | undefined {
    return this._userId
  }

  /**
   * Get the email used for the attempt
   */
  get email(): string {
    return this._email
  }

  /**
   * Get the IP address
   */
  get ipAddress(): string {
    return this._ipAddress
  }

  /**
   * Get the user agent
   */
  get userAgent(): string | undefined {
    return this._userAgent
  }

  /**
   * Get the attempt status
   */
  get status(): LoginAttemptStatus {
    return this._status
  }

  /**
   * Get the failure reason (if failed)
   */
  get failureReason(): string | undefined {
    return this._failureReason
  }

  /**
   * Get the attempt timestamp
   */
  get attemptedAt(): Date {
    return this._attemptedAt
  }

  /**
   * Check if the attempt was successful
   */
  get isSuccessful(): boolean {
    return this._status === 'success'
  }

  /**
   * Check if the attempt was blocked
   */
  get isBlocked(): boolean {
    return this._status === 'blocked'
  }

  /**
   * Create a new login attempt
   * Validates all invariants before creating the entity
   */
  static create(props: Omit<LoginAttemptProps, 'attemptedAt'>): Result<LoginAttempt, ValidationError> {
    // Validate email
    if (!props.email || typeof props.email !== 'string' || props.email.trim() === '') {
      return Result.fail(new ValidationError('Email is required', 'email'))
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(props.email)) {
      return Result.fail(new ValidationError('Invalid email format', 'email'))
    }

    // Validate IP address
    if (!props.ipAddress || typeof props.ipAddress !== 'string' || props.ipAddress.trim() === '') {
      return Result.fail(new ValidationError('IP address is required', 'ipAddress'))
    }

    // Validate status
    const validStatuses: LoginAttemptStatus[] = ['success', 'failed', 'blocked']
    if (!validStatuses.includes(props.status)) {
      return Result.fail(new ValidationError('Invalid login attempt status', 'status'))
    }

    return Result.ok(
      new LoginAttempt(EntityId.generate(), {
        ...props,
        attemptedAt: new Date(),
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(id: string, props: LoginAttemptProps): Result<LoginAttempt, ValidationError> {
    if (!id || typeof id !== 'string') {
      return Result.fail(new ValidationError('ID is required for reconstitution', 'id'))
    }

    if (!props.email || !props.ipAddress || !props.status) {
      return Result.fail(new ValidationError('Required fields missing for reconstitution', 'props'))
    }

    return Result.ok(new LoginAttempt(EntityId.fromString(id), props))
  }

  /**
   * Convert to plain object for persistence
   */
  toPlainObject(): {
    id: string
    userId?: string
    email: string
    ipAddress: string
    userAgent?: string
    status: LoginAttemptStatus
    failureReason?: string
    attemptedAt: Date
  } {
    return {
      id: this._id.value,
      userId: this._userId,
      email: this._email,
      ipAddress: this._ipAddress,
      userAgent: this._userAgent,
      status: this._status,
      failureReason: this._failureReason,
      attemptedAt: this._attemptedAt,
    }
  }
}
