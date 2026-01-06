/**
 * AttestationStatus Value Object
 *
 * Represents the status of a sponsor attestation on a document.
 * Attestations progress through: pending → signed → approved/flagged
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const ATTESTATION_STATUSES = [
  'pending',      // Awaiting sponsor signature
  'signed',       // Sponsor has signed
  'approved',     // Admin approved attestation
  'flagged',      // Flagged for fraud review
  'rejected',     // Admin rejected after review
  'expired',      // Attestation expired without signature
] as const

export type AttestationStatusType = (typeof ATTESTATION_STATUSES)[number]

const VALID_TRANSITIONS: Record<AttestationStatusType, readonly AttestationStatusType[]> = {
  pending: ['signed', 'expired'],
  signed: ['approved', 'flagged'],
  approved: [], // Terminal
  flagged: ['approved', 'rejected'],
  rejected: [], // Terminal
  expired: [], // Terminal
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isComplete: boolean
  readonly isValid: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red' | 'orange'
}

const STATUS_METADATA: Record<AttestationStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting sponsor signature',
    isComplete: false,
    isValid: false,
    color: 'yellow',
  },
  signed: {
    label: 'Signed',
    description: 'Sponsor has signed, awaiting review',
    isComplete: false,
    isValid: false,
    color: 'blue',
  },
  approved: {
    label: 'Approved',
    description: 'Attestation verified and approved',
    isComplete: true,
    isValid: true,
    color: 'green',
  },
  flagged: {
    label: 'Under Review',
    description: 'Flagged for fraud review',
    isComplete: false,
    isValid: false,
    color: 'orange',
  },
  rejected: {
    label: 'Rejected',
    description: 'Attestation was rejected',
    isComplete: true,
    isValid: false,
    color: 'red',
  },
  expired: {
    label: 'Expired',
    description: 'Request expired without signature',
    isComplete: true,
    isValid: false,
    color: 'gray',
  },
}

export class AttestationStatus {
  private readonly _value: AttestationStatusType

  private constructor(value: AttestationStatusType) {
    this._value = value
  }

  get value(): AttestationStatusType {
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

  get isComplete(): boolean {
    return this.metadata.isComplete
  }

  get isValid(): boolean {
    return this.metadata.isValid
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<AttestationStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as AttestationStatusType

    if (!ATTESTATION_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${ATTESTATION_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new AttestationStatus(normalized))
  }

  // Factory methods
  static pending(): AttestationStatus {
    return new AttestationStatus('pending')
  }

  static signed(): AttestationStatus {
    return new AttestationStatus('signed')
  }

  static approved(): AttestationStatus {
    return new AttestationStatus('approved')
  }

  static flagged(): AttestationStatus {
    return new AttestationStatus('flagged')
  }

  static rejected(): AttestationStatus {
    return new AttestationStatus('rejected')
  }

  static expired(): AttestationStatus {
    return new AttestationStatus('expired')
  }

  canTransitionTo(target: AttestationStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): AttestationStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new AttestationStatus(s))
  }

  transitionTo(target: AttestationStatus): Result<AttestationStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition attestation from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isSigned(): boolean {
    return this._value === 'signed'
  }

  isApproved(): boolean {
    return this._value === 'approved'
  }

  isFlagged(): boolean {
    return this._value === 'flagged'
  }

  isRejected(): boolean {
    return this._value === 'rejected'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  needsReview(): boolean {
    return this._value === 'signed' || this._value === 'flagged'
  }

  equals(other: AttestationStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
