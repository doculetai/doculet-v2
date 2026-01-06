/**
 * StudentStatus Value Object
 *
 * Represents the lifecycle status of a student in the system.
 * Tracks progression from registration through graduation or withdrawal.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const STUDENT_STATUSES = [
  'pending',              // Initial registration, awaiting email verification
  'profile_incomplete',   // Email verified, profile needs completion
  'documents_pending',    // Profile complete, documents not yet submitted
  'under_review',         // Documents submitted, awaiting verification
  'verified',             // All documents verified, ready for enrollment
  'enrolled',             // Enrolled in a program/institution
  'active',               // Actively studying
  'graduated',            // Successfully completed program
  'withdrawn',            // Voluntarily withdrew from program
  'suspended',            // Temporarily suspended (academic/disciplinary)
] as const

export type StudentStatusType = (typeof STUDENT_STATUSES)[number]

/**
 * Valid state transitions
 */
const VALID_TRANSITIONS: Record<StudentStatusType, readonly StudentStatusType[]> = {
  pending: ['profile_incomplete'],
  profile_incomplete: ['documents_pending', 'withdrawn'],
  documents_pending: ['under_review', 'withdrawn'],
  under_review: ['verified', 'documents_pending', 'withdrawn'],
  verified: ['enrolled', 'withdrawn'],
  enrolled: ['active', 'withdrawn', 'suspended'],
  active: ['graduated', 'withdrawn', 'suspended'],
  graduated: [], // Terminal state
  withdrawn: [], // Terminal state
  suspended: ['active', 'withdrawn'],
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly canApply: boolean
  readonly canReceiveFunding: boolean
  readonly isTerminal: boolean
  readonly requiresAction: boolean
}

const STATUS_METADATA: Record<StudentStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting email verification',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: true,
  },
  profile_incomplete: {
    label: 'Profile Incomplete',
    description: 'Profile needs to be completed',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: true,
  },
  documents_pending: {
    label: 'Documents Pending',
    description: 'Documents awaiting submission or verification',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: true,
  },
  under_review: {
    label: 'Under Review',
    description: 'Documents submitted, awaiting verification',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: false,
  },
  verified: {
    label: 'Verified',
    description: 'All documents verified, ready for enrollment',
    canApply: true,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: false,
  },
  enrolled: {
    label: 'Enrolled',
    description: 'Enrolled in a program',
    canApply: true,
    canReceiveFunding: true,
    isTerminal: false,
    requiresAction: false,
  },
  active: {
    label: 'Active',
    description: 'Actively studying',
    canApply: true,
    canReceiveFunding: true,
    isTerminal: false,
    requiresAction: false,
  },
  graduated: {
    label: 'Graduated',
    description: 'Successfully completed program',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: true,
    requiresAction: false,
  },
  withdrawn: {
    label: 'Withdrawn',
    description: 'Withdrew from program',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: true,
    requiresAction: false,
  },
  suspended: {
    label: 'Suspended',
    description: 'Temporarily suspended',
    canApply: false,
    canReceiveFunding: false,
    isTerminal: false,
    requiresAction: true,
  },
}

export class StudentStatus {
  private readonly _value: StudentStatusType

  private constructor(value: StudentStatusType) {
    this._value = value
  }

  get value(): StudentStatusType {
    return this._value
  }

  get metadata(): StatusMetadata {
    return STATUS_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get description(): string {
    return this.metadata.description
  }

  get canApply(): boolean {
    return this.metadata.canApply
  }

  get canReceiveFunding(): boolean {
    return this.metadata.canReceiveFunding
  }

  get isTerminal(): boolean {
    return this.metadata.isTerminal
  }

  get requiresAction(): boolean {
    return this.metadata.requiresAction
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<StudentStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as StudentStatusType

    if (!STUDENT_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid: ${STUDENT_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new StudentStatus(normalized))
  }

  /**
   * Create from trusted source (database)
   */
  static fromTrusted(value: StudentStatusType): StudentStatus {
    return new StudentStatus(value)
  }

  /**
   * Factory methods for common statuses
   */
  static pending(): StudentStatus {
    return new StudentStatus('pending')
  }

  static profileIncomplete(): StudentStatus {
    return new StudentStatus('profile_incomplete')
  }

  static documentsPending(): StudentStatus {
    return new StudentStatus('documents_pending')
  }

  static underReview(): StudentStatus {
    return new StudentStatus('under_review')
  }

  static verified(): StudentStatus {
    return new StudentStatus('verified')
  }

  static enrolled(): StudentStatus {
    return new StudentStatus('enrolled')
  }

  static active(): StudentStatus {
    return new StudentStatus('active')
  }

  static graduated(): StudentStatus {
    return new StudentStatus('graduated')
  }

  static withdrawn(): StudentStatus {
    return new StudentStatus('withdrawn')
  }

  static suspended(): StudentStatus {
    return new StudentStatus('suspended')
  }

  /**
   * Check if transition to target status is valid
   */
  canTransitionTo(target: StudentStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  /**
   * Get all valid next statuses
   */
  getValidTransitions(): StudentStatus[] {
    return VALID_TRANSITIONS[this._value].map(
      (status) => new StudentStatus(status)
    )
  }

  /**
   * Attempt to transition to new status
   */
  transitionTo(
    target: StudentStatus
  ): Result<StudentStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition student status from ${this._value} to ${target._value}`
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

  isProfileIncomplete(): boolean {
    return this._value === 'profile_incomplete'
  }

  isDocumentsPending(): boolean {
    return this._value === 'documents_pending'
  }

  isUnderReview(): boolean {
    return this._value === 'under_review'
  }

  isVerified(): boolean {
    return this._value === 'verified'
  }

  isEnrolled(): boolean {
    return this._value === 'enrolled'
  }

  isActive(): boolean {
    return this._value === 'active'
  }

  isGraduated(): boolean {
    return this._value === 'graduated'
  }

  isWithdrawn(): boolean {
    return this._value === 'withdrawn'
  }

  isSuspended(): boolean {
    return this._value === 'suspended'
  }

  /**
   * Check if student is in good standing (can use the platform)
   */
  isInGoodStanding(): boolean {
    return ['verified', 'enrolled', 'active'].includes(this._value)
  }

  /**
   * Check if student needs to complete onboarding steps
   */
  needsOnboarding(): boolean {
    return ['pending', 'profile_incomplete', 'documents_pending'].includes(this._value)
  }

  /**
   * Check if student is currently studying
   */
  isStudying(): boolean {
    return ['enrolled', 'active'].includes(this._value)
  }

  equals(other: StudentStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
