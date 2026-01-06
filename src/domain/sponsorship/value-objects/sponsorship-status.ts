/**
 * SponsorshipStatus Value Object
 *
 * Represents the lifecycle status of a sponsorship with state machine validation.
 * Sponsorships progress through: pending → accepted/declined, accepted → revoked
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const SPONSORSHIP_STATUSES = [
  'pending',    // Invitation sent, awaiting sponsor response
  'accepted',   // Sponsor accepted, relationship active
  'declined',   // Sponsor declined invitation
  'revoked',    // Relationship terminated by student or admin
  'expired',    // Invitation expired without response
] as const

export type SponsorshipStatusType = (typeof SPONSORSHIP_STATUSES)[number]

const VALID_TRANSITIONS: Record<SponsorshipStatusType, readonly SponsorshipStatusType[]> = {
  pending: ['accepted', 'declined', 'expired', 'revoked'],
  accepted: ['revoked'],
  declined: [], // Terminal state
  revoked: [],  // Terminal state
  expired: [],  // Terminal state
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isActive: boolean
  readonly isTerminal: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red'
}

const STATUS_METADATA: Record<SponsorshipStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting sponsor response',
    isActive: false,
    isTerminal: false,
    color: 'yellow',
  },
  accepted: {
    label: 'Active',
    description: 'Sponsorship is active',
    isActive: true,
    isTerminal: false,
    color: 'green',
  },
  declined: {
    label: 'Declined',
    description: 'Sponsor declined the invitation',
    isActive: false,
    isTerminal: true,
    color: 'gray',
  },
  revoked: {
    label: 'Revoked',
    description: 'Sponsorship was terminated',
    isActive: false,
    isTerminal: true,
    color: 'red',
  },
  expired: {
    label: 'Expired',
    description: 'Invitation expired',
    isActive: false,
    isTerminal: true,
    color: 'gray',
  },
}

export class SponsorshipStatus {
  private readonly _value: SponsorshipStatusType

  private constructor(value: SponsorshipStatusType) {
    this._value = value
  }

  get value(): SponsorshipStatusType {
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

  get isActive(): boolean {
    return this.metadata.isActive
  }

  get isTerminal(): boolean {
    return this.metadata.isTerminal
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<SponsorshipStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as SponsorshipStatusType

    if (!SPONSORSHIP_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${SPONSORSHIP_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new SponsorshipStatus(normalized))
  }

  // Factory methods
  static pending(): SponsorshipStatus {
    return new SponsorshipStatus('pending')
  }

  static accepted(): SponsorshipStatus {
    return new SponsorshipStatus('accepted')
  }

  static declined(): SponsorshipStatus {
    return new SponsorshipStatus('declined')
  }

  static revoked(): SponsorshipStatus {
    return new SponsorshipStatus('revoked')
  }

  static expired(): SponsorshipStatus {
    return new SponsorshipStatus('expired')
  }

  canTransitionTo(target: SponsorshipStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): SponsorshipStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new SponsorshipStatus(s))
  }

  transitionTo(target: SponsorshipStatus): Result<SponsorshipStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition sponsorship from ${this._value} to ${target._value}`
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

  isRevoked(): boolean {
    return this._value === 'revoked'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  equals(other: SponsorshipStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
