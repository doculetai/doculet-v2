/**
 * NotificationStatus Value Object
 *
 * Represents the lifecycle status of a notification with state machine validation.
 * Status flow: pending → queued → sent → delivered/failed
 *              failed → retry_pending → sent
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const NOTIFICATION_STATUSES = [
  'pending',        // Created, not yet queued
  'queued',         // In queue for processing
  'sent',           // Sent to provider
  'delivered',      // Confirmed delivered
  'failed',         // Failed to send
  'retry_pending',  // Scheduled for retry
  'cancelled',      // Cancelled before sending
] as const

export type NotificationStatusType = (typeof NOTIFICATION_STATUSES)[number]

const VALID_TRANSITIONS: Record<NotificationStatusType, readonly NotificationStatusType[]> = {
  pending: ['queued', 'cancelled'],
  queued: ['sent', 'failed', 'cancelled'],
  sent: ['delivered', 'failed'],
  delivered: [], // Terminal state
  failed: ['retry_pending'],
  retry_pending: ['queued', 'cancelled'],
  cancelled: [], // Terminal state
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isTerminal: boolean
  readonly isRetryable: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red' | 'orange'
}

const STATUS_METADATA: Record<NotificationStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Notification created, awaiting queue',
    isTerminal: false,
    isRetryable: false,
    color: 'gray',
  },
  queued: {
    label: 'Queued',
    description: 'In queue for processing',
    isTerminal: false,
    isRetryable: false,
    color: 'blue',
  },
  sent: {
    label: 'Sent',
    description: 'Sent to delivery provider',
    isTerminal: false,
    isRetryable: false,
    color: 'yellow',
  },
  delivered: {
    label: 'Delivered',
    description: 'Successfully delivered',
    isTerminal: true,
    isRetryable: false,
    color: 'green',
  },
  failed: {
    label: 'Failed',
    description: 'Failed to deliver',
    isTerminal: false,
    isRetryable: true,
    color: 'red',
  },
  retry_pending: {
    label: 'Retry Pending',
    description: 'Scheduled for retry',
    isTerminal: false,
    isRetryable: false,
    color: 'orange',
  },
  cancelled: {
    label: 'Cancelled',
    description: 'Notification cancelled',
    isTerminal: true,
    isRetryable: false,
    color: 'gray',
  },
}

export class NotificationStatus {
  private readonly _value: NotificationStatusType

  private constructor(value: NotificationStatusType) {
    this._value = value
  }

  get value(): NotificationStatusType {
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

  get isRetryable(): boolean {
    return this.metadata.isRetryable
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<NotificationStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as NotificationStatusType

    if (!NOTIFICATION_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${NOTIFICATION_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new NotificationStatus(normalized))
  }

  /**
   * Create from string (alias for create, for mapper compatibility)
   */
  static fromString(value: string): Result<NotificationStatus, ValidationError> {
    return NotificationStatus.create(value)
  }

  // Factory methods
  static pending(): NotificationStatus {
    return new NotificationStatus('pending')
  }

  static queued(): NotificationStatus {
    return new NotificationStatus('queued')
  }

  static sent(): NotificationStatus {
    return new NotificationStatus('sent')
  }

  static delivered(): NotificationStatus {
    return new NotificationStatus('delivered')
  }

  static failed(): NotificationStatus {
    return new NotificationStatus('failed')
  }

  static retryPending(): NotificationStatus {
    return new NotificationStatus('retry_pending')
  }

  static cancelled(): NotificationStatus {
    return new NotificationStatus('cancelled')
  }

  canTransitionTo(target: NotificationStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  getValidTransitions(): NotificationStatus[] {
    return VALID_TRANSITIONS[this._value].map((s) => new NotificationStatus(s))
  }

  transitionTo(target: NotificationStatus): Result<NotificationStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition notification from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isQueued(): boolean {
    return this._value === 'queued'
  }

  isSent(): boolean {
    return this._value === 'sent'
  }

  isDelivered(): boolean {
    return this._value === 'delivered'
  }

  isFailed(): boolean {
    return this._value === 'failed'
  }

  isRetryPending(): boolean {
    return this._value === 'retry_pending'
  }

  isCancelled(): boolean {
    return this._value === 'cancelled'
  }

  equals(other: NotificationStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
