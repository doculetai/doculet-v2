/**
 * Application Status Value Object
 *
 * Represents the current state of a university application.
 * Implements a state machine for valid status transitions.
 *
 * State Machine:
 *   draft → submitted → under_review → accepted/rejected
 *                            ↓    ↓         ↓
 *                  documents_requested    enrolled
 *                            ↓
 *                       waitlisted → accepted/rejected
 *   (any state) → withdrawn
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const APPLICATION_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'documents_requested',
  'waitlisted',
  'accepted',
  'rejected',
  'enrolled',
  'withdrawn',
] as const

export type ApplicationStatusType = (typeof APPLICATION_STATUSES)[number]

// Valid state transitions
const VALID_TRANSITIONS: Record<ApplicationStatusType, ApplicationStatusType[]> = {
  draft: ['submitted', 'withdrawn'],
  submitted: ['under_review', 'withdrawn'],
  under_review: ['documents_requested', 'waitlisted', 'accepted', 'rejected', 'withdrawn'],
  documents_requested: ['under_review', 'withdrawn'], // Returns to review when documents provided
  waitlisted: ['accepted', 'rejected', 'withdrawn'], // Can be accepted or rejected from waitlist
  accepted: ['enrolled', 'withdrawn'],
  rejected: ['withdrawn'], // Can only withdraw after rejection (for records)
  enrolled: ['withdrawn'], // Can withdraw even after enrollment
  withdrawn: [], // Terminal state
}

interface StatusMetadata {
  label: string
  description: string
  isTerminal: boolean
  requiresAction: 'student' | 'university' | 'none'
}

const STATUS_METADATA: Record<ApplicationStatusType, StatusMetadata> = {
  draft: {
    label: 'Draft',
    description: 'Application in progress, not yet submitted',
    isTerminal: false,
    requiresAction: 'student',
  },
  submitted: {
    label: 'Submitted',
    description: 'Application submitted, awaiting review',
    isTerminal: false,
    requiresAction: 'university',
  },
  under_review: {
    label: 'Under Review',
    description: 'Application being reviewed by university',
    isTerminal: false,
    requiresAction: 'university',
  },
  documents_requested: {
    label: 'Documents Requested',
    description: 'Additional documents requested from student',
    isTerminal: false,
    requiresAction: 'student',
  },
  waitlisted: {
    label: 'Waitlisted',
    description: 'Application placed on waitlist pending availability',
    isTerminal: false,
    requiresAction: 'none',
  },
  accepted: {
    label: 'Accepted',
    description: 'Application accepted, awaiting enrollment',
    isTerminal: false,
    requiresAction: 'student',
  },
  rejected: {
    label: 'Rejected',
    description: 'Application rejected by university',
    isTerminal: true,
    requiresAction: 'none',
  },
  enrolled: {
    label: 'Enrolled',
    description: 'Student successfully enrolled',
    isTerminal: true,
    requiresAction: 'none',
  },
  withdrawn: {
    label: 'Withdrawn',
    description: 'Application withdrawn by student',
    isTerminal: true,
    requiresAction: 'none',
  },
}

export class ApplicationStatus {
  private readonly _value: ApplicationStatusType

  private constructor(value: ApplicationStatusType) {
    this._value = value
  }

  get value(): ApplicationStatusType {
    return this._value
  }

  get label(): string {
    return STATUS_METADATA[this._value].label
  }

  get description(): string {
    return STATUS_METADATA[this._value].description
  }

  get isTerminal(): boolean {
    return STATUS_METADATA[this._value].isTerminal
  }

  get requiresAction(): 'student' | 'university' | 'none' {
    return STATUS_METADATA[this._value].requiresAction
  }

  static create(value: string): Result<ApplicationStatus, ValidationError> {
    if (!APPLICATION_STATUSES.includes(value as ApplicationStatusType)) {
      return Result.fail(
        new ValidationError(
          'ApplicationStatus',
          `Invalid status: ${value}. Must be one of: ${APPLICATION_STATUSES.join(', ')}`
        )
      )
    }
    return Result.ok(new ApplicationStatus(value as ApplicationStatusType))
  }

  // Factory methods
  static draft(): ApplicationStatus {
    return new ApplicationStatus('draft')
  }

  static submitted(): ApplicationStatus {
    return new ApplicationStatus('submitted')
  }

  static underReview(): ApplicationStatus {
    return new ApplicationStatus('under_review')
  }

  static accepted(): ApplicationStatus {
    return new ApplicationStatus('accepted')
  }

  static rejected(): ApplicationStatus {
    return new ApplicationStatus('rejected')
  }

  static enrolled(): ApplicationStatus {
    return new ApplicationStatus('enrolled')
  }

  static withdrawn(): ApplicationStatus {
    return new ApplicationStatus('withdrawn')
  }

  static documentsRequested(): ApplicationStatus {
    return new ApplicationStatus('documents_requested')
  }

  static waitlisted(): ApplicationStatus {
    return new ApplicationStatus('waitlisted')
  }

  // State queries
  isDraft(): boolean {
    return this._value === 'draft'
  }

  isSubmitted(): boolean {
    return this._value === 'submitted'
  }

  isUnderReview(): boolean {
    return this._value === 'under_review'
  }

  isAccepted(): boolean {
    return this._value === 'accepted'
  }

  isRejected(): boolean {
    return this._value === 'rejected'
  }

  isEnrolled(): boolean {
    return this._value === 'enrolled'
  }

  isWithdrawn(): boolean {
    return this._value === 'withdrawn'
  }

  isDocumentsRequested(): boolean {
    return this._value === 'documents_requested'
  }

  isWaitlisted(): boolean {
    return this._value === 'waitlisted'
  }

  isPending(): boolean {
    return ['draft', 'submitted', 'under_review', 'documents_requested', 'waitlisted'].includes(
      this._value
    )
  }

  isActive(): boolean {
    return !this.isTerminal
  }

  canBeEdited(): boolean {
    return this._value === 'draft'
  }

  canBeWithdrawn(): boolean {
    return VALID_TRANSITIONS[this._value].includes('withdrawn')
  }

  // State machine
  canTransitionTo(target: ApplicationStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  transitionTo(
    target: ApplicationStatus
  ): Result<ApplicationStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      const validTransitions = VALID_TRANSITIONS[this._value].join(', ') || 'none'
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition ApplicationStatus from '${this._value}' to '${target._value}'. Valid transitions: ${validTransitions}`
        )
      )
    }
    return Result.ok(target)
  }

  getValidTransitions(): ApplicationStatusType[] {
    return VALID_TRANSITIONS[this._value]
  }

  equals(other: ApplicationStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: ApplicationStatusType; label: string; isTerminal: boolean } {
    return {
      value: this._value,
      label: this.label,
      isTerminal: this.isTerminal,
    }
  }
}
