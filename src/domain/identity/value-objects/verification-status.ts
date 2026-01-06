/**
 * IdentityVerificationStatus Value Object
 *
 * State machine for identity verification workflow.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const IDENTITY_VERIFICATION_STATUSES = [
  'pending',           // Verification requested, not started
  'in_progress',       // API calls in progress
  'bvn_verified',      // BVN verification complete
  'nin_verified',      // NIN verification complete
  'face_verified',     // Liveness/face check complete
  'completed',         // All verifications passed
  'failed',            // Verification failed
  'expired',           // Verification session expired
] as const

export type IdentityVerificationStatusType = (typeof IDENTITY_VERIFICATION_STATUSES)[number]

/**
 * Valid state transitions
 */
const VALID_TRANSITIONS: Record<IdentityVerificationStatusType, readonly IdentityVerificationStatusType[]> = {
  pending: ['in_progress', 'expired'],
  in_progress: ['bvn_verified', 'nin_verified', 'failed', 'expired'],
  bvn_verified: ['nin_verified', 'face_verified', 'completed', 'failed'],
  nin_verified: ['bvn_verified', 'face_verified', 'completed', 'failed'],
  face_verified: ['completed', 'failed'],
  completed: [], // Terminal success state
  failed: ['pending'], // Can retry
  expired: ['pending'], // Can restart
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isTerminal: boolean
  readonly isSuccess: boolean
  readonly canRetry: boolean
}

const STATUS_METADATA: Record<IdentityVerificationStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Verification awaiting start',
    isTerminal: false,
    isSuccess: false,
    canRetry: false,
  },
  in_progress: {
    label: 'In Progress',
    description: 'Verification in progress',
    isTerminal: false,
    isSuccess: false,
    canRetry: false,
  },
  bvn_verified: {
    label: 'BVN Verified',
    description: 'BVN verification successful',
    isTerminal: false,
    isSuccess: false,
    canRetry: false,
  },
  nin_verified: {
    label: 'NIN Verified',
    description: 'NIN verification successful',
    isTerminal: false,
    isSuccess: false,
    canRetry: false,
  },
  face_verified: {
    label: 'Face Verified',
    description: 'Face/liveness check successful',
    isTerminal: false,
    isSuccess: false,
    canRetry: false,
  },
  completed: {
    label: 'Completed',
    description: 'All identity verifications successful',
    isTerminal: true,
    isSuccess: true,
    canRetry: false,
  },
  failed: {
    label: 'Failed',
    description: 'Identity verification failed',
    isTerminal: true,
    isSuccess: false,
    canRetry: true,
  },
  expired: {
    label: 'Expired',
    description: 'Verification session expired',
    isTerminal: true,
    isSuccess: false,
    canRetry: true,
  },
}

export class IdentityVerificationStatus {
  private readonly _value: IdentityVerificationStatusType

  private constructor(value: IdentityVerificationStatusType) {
    this._value = value
  }

  get value(): IdentityVerificationStatusType {
    return this._value
  }

  get metadata(): StatusMetadata {
    return STATUS_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get isTerminal(): boolean {
    return this.metadata.isTerminal
  }

  get isSuccess(): boolean {
    return this.metadata.isSuccess
  }

  get canRetry(): boolean {
    return this.metadata.canRetry
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<IdentityVerificationStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as IdentityVerificationStatusType

    if (!IDENTITY_VERIFICATION_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid: ${IDENTITY_VERIFICATION_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new IdentityVerificationStatus(normalized))
  }

  /**
   * Factory methods
   */
  static pending(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('pending')
  }

  static inProgress(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('in_progress')
  }

  static bvnVerified(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('bvn_verified')
  }

  static ninVerified(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('nin_verified')
  }

  static faceVerified(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('face_verified')
  }

  static completed(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('completed')
  }

  static failed(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('failed')
  }

  static expired(): IdentityVerificationStatus {
    return new IdentityVerificationStatus('expired')
  }

  /**
   * Check if transition is valid
   */
  canTransitionTo(target: IdentityVerificationStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  /**
   * Attempt transition
   */
  transitionTo(
    target: IdentityVerificationStatus
  ): Result<IdentityVerificationStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition identity verification from ${this._value} to ${target._value}`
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

  isInProgress(): boolean {
    return this._value === 'in_progress'
  }

  isBvnVerified(): boolean {
    return this._value === 'bvn_verified'
  }

  isNinVerified(): boolean {
    return this._value === 'nin_verified'
  }

  isFaceVerified(): boolean {
    return this._value === 'face_verified'
  }

  isCompleted(): boolean {
    return this._value === 'completed'
  }

  isFailed(): boolean {
    return this._value === 'failed'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  /**
   * Check if any ID verification is complete
   */
  hasIdVerification(): boolean {
    return ['bvn_verified', 'nin_verified', 'face_verified', 'completed'].includes(this._value)
  }

  equals(other: IdentityVerificationStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
