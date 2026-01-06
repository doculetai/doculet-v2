/**
 * ProfileStatus Value Object
 *
 * Represents the lifecycle status of a user profile.
 * Tracks onboarding progress and account state.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const PROFILE_STATUSES = [
  'pending',      // Account created, email not verified
  'onboarding',   // Email verified, completing profile
  'active',       // Profile complete, fully operational
  'suspended',    // Temporarily disabled (security/policy)
  'deactivated',  // User-initiated deactivation
  'deleted',      // Soft-deleted, scheduled for removal
] as const

export type ProfileStatusType = (typeof PROFILE_STATUSES)[number]

/**
 * Valid state transitions
 */
const VALID_TRANSITIONS: Record<ProfileStatusType, readonly ProfileStatusType[]> = {
  pending: ['onboarding', 'deleted'],
  onboarding: ['active', 'deleted'],
  active: ['suspended', 'deactivated'],
  suspended: ['active', 'deactivated', 'deleted'],
  deactivated: ['active', 'deleted'],
  deleted: [], // Terminal state
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly canLogin: boolean
  readonly canPerformActions: boolean
  readonly isTerminal: boolean
}

const STATUS_METADATA: Record<ProfileStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Email verification pending',
    canLogin: true,
    canPerformActions: false,
    isTerminal: false,
  },
  onboarding: {
    label: 'Onboarding',
    description: 'Completing profile setup',
    canLogin: true,
    canPerformActions: false,
    isTerminal: false,
  },
  active: {
    label: 'Active',
    description: 'Account fully operational',
    canLogin: true,
    canPerformActions: true,
    isTerminal: false,
  },
  suspended: {
    label: 'Suspended',
    description: 'Account temporarily disabled',
    canLogin: false,
    canPerformActions: false,
    isTerminal: false,
  },
  deactivated: {
    label: 'Deactivated',
    description: 'Account deactivated by user',
    canLogin: false,
    canPerformActions: false,
    isTerminal: false,
  },
  deleted: {
    label: 'Deleted',
    description: 'Account scheduled for deletion',
    canLogin: false,
    canPerformActions: false,
    isTerminal: true,
  },
}

export class ProfileStatus {
  private readonly _value: ProfileStatusType

  private constructor(value: ProfileStatusType) {
    this._value = value
  }

  get value(): ProfileStatusType {
    return this._value
  }

  get metadata(): StatusMetadata {
    return STATUS_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get canLogin(): boolean {
    return this.metadata.canLogin
  }

  get canPerformActions(): boolean {
    return this.metadata.canPerformActions
  }

  get isTerminal(): boolean {
    return this.metadata.isTerminal
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<ProfileStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as ProfileStatusType

    if (!PROFILE_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid: ${PROFILE_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new ProfileStatus(normalized))
  }

  /**
   * Factory methods
   */
  static pending(): ProfileStatus {
    return new ProfileStatus('pending')
  }

  static onboarding(): ProfileStatus {
    return new ProfileStatus('onboarding')
  }

  static active(): ProfileStatus {
    return new ProfileStatus('active')
  }

  static suspended(): ProfileStatus {
    return new ProfileStatus('suspended')
  }

  static deactivated(): ProfileStatus {
    return new ProfileStatus('deactivated')
  }

  static deleted(): ProfileStatus {
    return new ProfileStatus('deleted')
  }

  /**
   * Check if transition to target status is valid
   */
  canTransitionTo(target: ProfileStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  /**
   * Get all valid next statuses
   */
  getValidTransitions(): ProfileStatus[] {
    return VALID_TRANSITIONS[this._value].map(
      (status) => new ProfileStatus(status)
    )
  }

  /**
   * Attempt to transition to new status
   */
  transitionTo(
    target: ProfileStatus
  ): Result<ProfileStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition profile from ${this._value} to ${target._value}`
        )
      )
    }

    return Result.ok(target)
  }

  /**
   * Status predicates
   */
  isPending(): boolean {
    return this._value === 'pending'
  }

  isOnboarding(): boolean {
    return this._value === 'onboarding'
  }

  isActive(): boolean {
    return this._value === 'active'
  }

  isSuspended(): boolean {
    return this._value === 'suspended'
  }

  isDeactivated(): boolean {
    return this._value === 'deactivated'
  }

  isDeleted(): boolean {
    return this._value === 'deleted'
  }

  /**
   * Check if account is operational
   */
  isOperational(): boolean {
    return this._value === 'active'
  }

  /**
   * Check if account needs attention (onboarding or pending)
   */
  needsAttention(): boolean {
    return this._value === 'pending' || this._value === 'onboarding'
  }

  equals(other: ProfileStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
