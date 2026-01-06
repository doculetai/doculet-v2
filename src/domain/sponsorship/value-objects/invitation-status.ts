/**
 * InvitationStatus Value Object
 *
 * Represents the status of a sponsor invitation with state machine validation.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const INVITATION_STATUSES = [
  'pending',    // Invitation sent, awaiting response
  'accepted',   // Sponsor accepted
  'declined',   // Sponsor declined
  'expired',    // Expired without response
  'cancelled',  // Cancelled by student
] as const

export type InvitationStatusType = (typeof INVITATION_STATUSES)[number]

const VALID_TRANSITIONS: Record<InvitationStatusType, readonly InvitationStatusType[]> = {
  pending: ['accepted', 'declined', 'expired', 'cancelled'],
  accepted: [],   // Terminal
  declined: [],   // Terminal
  expired: [],    // Terminal (could allow resend which creates new invitation)
  cancelled: [],  // Terminal
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isTerminal: boolean
  readonly canResend: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red'
}

const STATUS_METADATA: Record<InvitationStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting sponsor response',
    isTerminal: false,
    canResend: true,
    color: 'yellow',
  },
  accepted: {
    label: 'Accepted',
    description: 'Sponsor accepted the invitation',
    isTerminal: true,
    canResend: false,
    color: 'green',
  },
  declined: {
    label: 'Declined',
    description: 'Sponsor declined the invitation',
    isTerminal: true,
    canResend: false,
    color: 'red',
  },
  expired: {
    label: 'Expired',
    description: 'Invitation expired',
    isTerminal: true,
    canResend: true, // Can create new invitation
    color: 'gray',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Invitation cancelled by student',
    isTerminal: true,
    canResend: false,
    color: 'gray',
  },
}

export class InvitationStatus {
  private readonly _value: InvitationStatusType

  private constructor(value: InvitationStatusType) {
    this._value = value
  }

  get value(): InvitationStatusType {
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

  get isTerminal(): boolean {
    return this.metadata.isTerminal
  }

  get canResend(): boolean {
    return this.metadata.canResend
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<InvitationStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as InvitationStatusType

    if (!INVITATION_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${INVITATION_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new InvitationStatus(normalized))
  }

  // Factory methods
  static pending(): InvitationStatus {
    return new InvitationStatus('pending')
  }

  static accepted(): InvitationStatus {
    return new InvitationStatus('accepted')
  }

  static declined(): InvitationStatus {
    return new InvitationStatus('declined')
  }

  static expired(): InvitationStatus {
    return new InvitationStatus('expired')
  }

  static cancelled(): InvitationStatus {
    return new InvitationStatus('cancelled')
  }

  canTransitionTo(target: InvitationStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): InvitationStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new InvitationStatus(s))
  }

  transitionTo(target: InvitationStatus): Result<InvitationStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition invitation from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isAccepted(): boolean {
    return this._value === 'accepted'
  }

  isDeclined(): boolean {
    return this._value === 'declined'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  isCancelled(): boolean {
    return this._value === 'cancelled'
  }

  equals(other: InvitationStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
