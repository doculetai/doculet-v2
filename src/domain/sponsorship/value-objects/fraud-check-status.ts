/**
 * FraudCheckStatus Value Object
 *
 * Represents the fraud check status for a sponsorship or attestation.
 * Used to track automated and manual fraud detection results.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const FRAUD_CHECK_STATUSES = [
  'pending',    // Not yet checked
  'passed',     // No fraud indicators detected
  'flagged',    // Automated flags detected, needs review
  'cleared',    // Manually reviewed and cleared
  'blocked',    // Confirmed fraud, blocked
] as const

export type FraudCheckStatusType = (typeof FRAUD_CHECK_STATUSES)[number]

const VALID_TRANSITIONS: Record<FraudCheckStatusType, readonly FraudCheckStatusType[]> = {
  pending: ['passed', 'flagged', 'blocked'],
  passed: ['flagged'], // Can be re-flagged if new evidence emerges
  flagged: ['cleared', 'blocked'],
  cleared: ['flagged'], // Can be re-flagged
  blocked: [], // Terminal
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isSafe: boolean
  readonly needsReview: boolean
  readonly color: 'gray' | 'green' | 'yellow' | 'red'
}

const STATUS_METADATA: Record<FraudCheckStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Fraud check not yet completed',
    isSafe: false,
    needsReview: false,
    color: 'gray',
  },
  passed: {
    label: 'Passed',
    description: 'No fraud indicators detected',
    isSafe: true,
    needsReview: false,
    color: 'green',
  },
  flagged: {
    label: 'Flagged',
    description: 'Potential fraud indicators detected',
    isSafe: false,
    needsReview: true,
    color: 'yellow',
  },
  cleared: {
    label: 'Cleared',
    description: 'Manually reviewed and cleared',
    isSafe: true,
    needsReview: false,
    color: 'green',
  },
  blocked: {
    label: 'Blocked',
    description: 'Confirmed fraudulent activity',
    isSafe: false,
    needsReview: false,
    color: 'red',
  },
}

export class FraudCheckStatus {
  private readonly _value: FraudCheckStatusType

  private constructor(value: FraudCheckStatusType) {
    this._value = value
  }

  get value(): FraudCheckStatusType {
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

  get isSafe(): boolean {
    return this.metadata.isSafe
  }

  get needsReview(): boolean {
    return this.metadata.needsReview
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<FraudCheckStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as FraudCheckStatusType

    if (!FRAUD_CHECK_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${FRAUD_CHECK_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new FraudCheckStatus(normalized))
  }

  // Factory methods
  static pending(): FraudCheckStatus {
    return new FraudCheckStatus('pending')
  }

  static passed(): FraudCheckStatus {
    return new FraudCheckStatus('passed')
  }

  static flagged(): FraudCheckStatus {
    return new FraudCheckStatus('flagged')
  }

  static cleared(): FraudCheckStatus {
    return new FraudCheckStatus('cleared')
  }

  static blocked(): FraudCheckStatus {
    return new FraudCheckStatus('blocked')
  }

  canTransitionTo(target: FraudCheckStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): FraudCheckStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new FraudCheckStatus(s))
  }

  transitionTo(target: FraudCheckStatus): Result<FraudCheckStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition fraud status from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isPassed(): boolean {
    return this._value === 'passed'
  }

  isFlagged(): boolean {
    return this._value === 'flagged'
  }

  isCleared(): boolean {
    return this._value === 'cleared'
  }

  isBlocked(): boolean {
    return this._value === 'blocked'
  }

  /**
   * Check if this status allows the operation to proceed
   */
  allowsOperation(): boolean {
    return this._value === 'passed' || this._value === 'cleared' || this._value === 'pending'
  }

  equals(other: FraudCheckStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
