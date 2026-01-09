/**
 * DisbursementStatus Value Object
 *
 * Represents the lifecycle status of a disbursement with state machine validation.
 * Disbursements progress through: pending → approved → processing → completed/failed
 * Can also be cancelled or refunded.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const DISBURSEMENT_STATUSES = [
  'pending',    // Initial state, awaiting approval
  'approved',   // Approved, ready for processing
  'processing', // Payment processing in progress
  'completed',  // Payment succeeded
  'failed',     // Payment failed
  'cancelled',  // Cancelled before processing
  'refunded',   // Refunded after completion
] as const

export type DisbursementStatusType = (typeof DISBURSEMENT_STATUSES)[number]

const VALID_TRANSITIONS: Record<DisbursementStatusType, readonly DisbursementStatusType[]> = {
  pending: ['approved', 'cancelled'],
  approved: ['processing', 'cancelled'],
  processing: ['completed', 'failed'],
  completed: ['refunded'],
  failed: [],      // Terminal state
  cancelled: [],   // Terminal state
  refunded: [],    // Terminal state
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isActive: boolean
  readonly isTerminal: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red'
}

const STATUS_METADATA: Record<DisbursementStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Awaiting approval',
    isActive: false,
    isTerminal: false,
    color: 'yellow',
  },
  approved: {
    label: 'Approved',
    description: 'Approved and ready for processing',
    isActive: true,
    isTerminal: false,
    color: 'blue',
  },
  processing: {
    label: 'Processing',
    description: 'Payment processing in progress',
    isActive: true,
    isTerminal: false,
    color: 'blue',
  },
  completed: {
    label: 'Completed',
    description: 'Payment completed successfully',
    isActive: false,
    isTerminal: true,
    color: 'green',
  },
  failed: {
    label: 'Failed',
    description: 'Payment failed',
    isActive: false,
    isTerminal: true,
    color: 'red',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Disbursement was cancelled',
    isActive: false,
    isTerminal: true,
    color: 'gray',
  },
  refunded: {
    label: 'Refunded',
    description: 'Payment was refunded',
    isActive: false,
    isTerminal: true,
    color: 'gray',
  },
}

export class DisbursementStatus {
  private readonly _value: DisbursementStatusType

  private constructor(value: DisbursementStatusType) {
    this._value = value
  }

  get value(): DisbursementStatusType {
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

  static create(value: string): Result<DisbursementStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as DisbursementStatusType

    if (!DISBURSEMENT_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${DISBURSEMENT_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new DisbursementStatus(normalized))
  }

  // Factory methods
  static pending(): DisbursementStatus {
    return new DisbursementStatus('pending')
  }

  static approved(): DisbursementStatus {
    return new DisbursementStatus('approved')
  }

  static processing(): DisbursementStatus {
    return new DisbursementStatus('processing')
  }

  static completed(): DisbursementStatus {
    return new DisbursementStatus('completed')
  }

  static failed(): DisbursementStatus {
    return new DisbursementStatus('failed')
  }

  static cancelled(): DisbursementStatus {
    return new DisbursementStatus('cancelled')
  }

  static refunded(): DisbursementStatus {
    return new DisbursementStatus('refunded')
  }

  canTransitionTo(target: DisbursementStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): DisbursementStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new DisbursementStatus(s))
  }

  transitionTo(target: DisbursementStatus): Result<DisbursementStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition disbursement from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isApproved(): boolean {
    return this._value === 'approved'
  }

  isProcessing(): boolean {
    return this._value === 'processing'
  }

  isCompleted(): boolean {
    return this._value === 'completed'
  }

  isFailed(): boolean {
    return this._value === 'failed'
  }

  isCancelled(): boolean {
    return this._value === 'cancelled'
  }

  isRefunded(): boolean {
    return this._value === 'refunded'
  }

  equals(other: DisbursementStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
