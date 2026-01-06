/**
 * Transaction Status Value Object
 *
 * Represents the current state of a credit transaction.
 * Implements a state machine for valid status transitions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const TRANSACTION_STATUSES = [
  'pending',
  'completed',
  'failed',
  'refunded',
  'cancelled',
] as const

export type TransactionStatusType = (typeof TRANSACTION_STATUSES)[number]

// Valid state transitions
const VALID_TRANSITIONS: Record<TransactionStatusType, TransactionStatusType[]> = {
  pending: ['completed', 'failed', 'cancelled'],
  completed: ['refunded'],
  failed: [], // Terminal state
  refunded: [], // Terminal state
  cancelled: [], // Terminal state
}

interface StatusMetadata {
  label: string
  description: string
  isTerminal: boolean
  isSuccess: boolean
}

const STATUS_METADATA: Record<TransactionStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Transaction is processing',
    isTerminal: false,
    isSuccess: false,
  },
  completed: {
    label: 'Completed',
    description: 'Transaction completed successfully',
    isTerminal: false, // Can still be refunded
    isSuccess: true,
  },
  failed: {
    label: 'Failed',
    description: 'Transaction failed',
    isTerminal: true,
    isSuccess: false,
  },
  refunded: {
    label: 'Refunded',
    description: 'Transaction was refunded',
    isTerminal: true,
    isSuccess: false,
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Transaction was cancelled',
    isTerminal: true,
    isSuccess: false,
  },
}

export class TransactionStatus {
  private readonly _value: TransactionStatusType

  private constructor(value: TransactionStatusType) {
    this._value = value
  }

  get value(): TransactionStatusType {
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

  get isSuccess(): boolean {
    return STATUS_METADATA[this._value].isSuccess
  }

  static create(value: string): Result<TransactionStatus, ValidationError> {
    if (!TRANSACTION_STATUSES.includes(value as TransactionStatusType)) {
      return Result.fail(
        new ValidationError(
          'TransactionStatus',
          `Invalid status: ${value}. Must be one of: ${TRANSACTION_STATUSES.join(', ')}`
        )
      )
    }
    return Result.ok(new TransactionStatus(value as TransactionStatusType))
  }

  // Factory methods
  static pending(): TransactionStatus {
    return new TransactionStatus('pending')
  }

  static completed(): TransactionStatus {
    return new TransactionStatus('completed')
  }

  static failed(): TransactionStatus {
    return new TransactionStatus('failed')
  }

  static refunded(): TransactionStatus {
    return new TransactionStatus('refunded')
  }

  static cancelled(): TransactionStatus {
    return new TransactionStatus('cancelled')
  }

  // State queries
  isPending(): boolean {
    return this._value === 'pending'
  }

  isCompleted(): boolean {
    return this._value === 'completed'
  }

  isFailed(): boolean {
    return this._value === 'failed'
  }

  isRefunded(): boolean {
    return this._value === 'refunded'
  }

  isCancelled(): boolean {
    return this._value === 'cancelled'
  }

  canBeRefunded(): boolean {
    return this._value === 'completed'
  }

  // State machine
  canTransitionTo(target: TransactionStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  transitionTo(
    target: TransactionStatus
  ): Result<TransactionStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Valid transitions from ${this._value}: ${VALID_TRANSITIONS[this._value].join(', ') || 'none'}`
        )
      )
    }
    return Result.ok(target)
  }

  getValidTransitions(): TransactionStatusType[] {
    return VALID_TRANSITIONS[this._value]
  }

  equals(other: TransactionStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): { value: TransactionStatusType; label: string; isTerminal: boolean } {
    return {
      value: this._value,
      label: this.label,
      isTerminal: this.isTerminal,
    }
  }
}
