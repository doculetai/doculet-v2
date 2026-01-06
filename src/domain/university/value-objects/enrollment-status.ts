/**
 * Enrollment Status Value Object
 *
 * Represents the current state of a student enrollment.
 * Implements a state machine for valid status transitions.
 *
 * State Machine:
 *   pending → active → completed
 *          ↘        ↘
 *           withdrawn
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const ENROLLMENT_STATUSES = [
  'pending',
  'active',
  'completed',
  'withdrawn',
  'deferred',
  'suspended',
] as const

export type EnrollmentStatusType = (typeof ENROLLMENT_STATUSES)[number]

// Valid state transitions
const VALID_TRANSITIONS: Record<EnrollmentStatusType, EnrollmentStatusType[]> = {
  pending: ['active', 'withdrawn', 'deferred'],
  active: ['completed', 'withdrawn', 'suspended'],
  completed: [], // Terminal state
  withdrawn: [], // Terminal state
  deferred: ['pending', 'withdrawn'], // Can return to pending or withdraw
  suspended: ['active', 'withdrawn'], // Can return to active or withdraw
}

interface StatusMetadata {
  label: string
  description: string
  isTerminal: boolean
  isActive: boolean
}

const STATUS_METADATA: Record<EnrollmentStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Enrollment pending, awaiting activation',
    isTerminal: false,
    isActive: false,
  },
  active: {
    label: 'Active',
    description: 'Student actively enrolled',
    isTerminal: false,
    isActive: true,
  },
  completed: {
    label: 'Completed',
    description: 'Student successfully completed program',
    isTerminal: true,
    isActive: false,
  },
  withdrawn: {
    label: 'Withdrawn',
    description: 'Student withdrew from program',
    isTerminal: true,
    isActive: false,
  },
  deferred: {
    label: 'Deferred',
    description: 'Enrollment deferred to later term',
    isTerminal: false,
    isActive: false,
  },
  suspended: {
    label: 'Suspended',
    description: 'Enrollment temporarily suspended',
    isTerminal: false,
    isActive: false,
  },
}

export class EnrollmentStatus {
  private readonly _value: EnrollmentStatusType

  private constructor(value: EnrollmentStatusType) {
    this._value = value
  }

  get value(): EnrollmentStatusType {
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

  get isActive(): boolean {
    return STATUS_METADATA[this._value].isActive
  }

  static create(value: string): Result<EnrollmentStatus, ValidationError> {
    if (!ENROLLMENT_STATUSES.includes(value as EnrollmentStatusType)) {
      return Result.fail(
        new ValidationError(
          'EnrollmentStatus',
          `Invalid status: ${value}. Must be one of: ${ENROLLMENT_STATUSES.join(', ')}`
        )
      )
    }
    return Result.ok(new EnrollmentStatus(value as EnrollmentStatusType))
  }

  // Factory methods
  static pending(): EnrollmentStatus {
    return new EnrollmentStatus('pending')
  }

  static active(): EnrollmentStatus {
    return new EnrollmentStatus('active')
  }

  static completed(): EnrollmentStatus {
    return new EnrollmentStatus('completed')
  }

  static withdrawn(): EnrollmentStatus {
    return new EnrollmentStatus('withdrawn')
  }

  static deferred(): EnrollmentStatus {
    return new EnrollmentStatus('deferred')
  }

  static suspended(): EnrollmentStatus {
    return new EnrollmentStatus('suspended')
  }

  // State queries
  isPending(): boolean {
    return this._value === 'pending'
  }

  isActiveEnrollment(): boolean {
    return this._value === 'active'
  }

  isCompleted(): boolean {
    return this._value === 'completed'
  }

  isWithdrawn(): boolean {
    return this._value === 'withdrawn'
  }

  isDeferred(): boolean {
    return this._value === 'deferred'
  }

  isSuspended(): boolean {
    return this._value === 'suspended'
  }

  canBeActivated(): boolean {
    return VALID_TRANSITIONS[this._value].includes('active')
  }

  canBeWithdrawn(): boolean {
    return VALID_TRANSITIONS[this._value].includes('withdrawn')
  }

  // State machine
  canTransitionTo(target: EnrollmentStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  transitionTo(
    target: EnrollmentStatus
  ): Result<EnrollmentStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      const validTransitions = VALID_TRANSITIONS[this._value].join(', ') || 'none'
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition EnrollmentStatus from '${this._value}' to '${target._value}'. Valid transitions: ${validTransitions}`
        )
      )
    }
    return Result.ok(target)
  }

  getValidTransitions(): EnrollmentStatusType[] {
    return VALID_TRANSITIONS[this._value]
  }

  equals(other: EnrollmentStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: EnrollmentStatusType; label: string; isTerminal: boolean; isActive: boolean } {
    return {
      value: this._value,
      label: this.label,
      isTerminal: this.isTerminal,
      isActive: this.isActive,
    }
  }
}
