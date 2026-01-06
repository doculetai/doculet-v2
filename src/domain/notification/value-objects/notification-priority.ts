/**
 * NotificationPriority Value Object
 *
 * Represents the urgency level of a notification.
 * Critical notifications bypass quiet hours and rate limits.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export const PRIORITY_LEVELS = ['low', 'normal', 'high', 'critical'] as const

export type NotificationPriorityType = (typeof PRIORITY_LEVELS)[number]

interface PriorityMetadata {
  readonly label: string
  readonly description: string
  readonly numericValue: number
  readonly bypassQuietHours: boolean
  readonly maxRetries: number
  readonly retryDelayMinutes: number
}

const PRIORITY_METADATA: Record<NotificationPriorityType, PriorityMetadata> = {
  low: {
    label: 'Low',
    description: 'Non-urgent notification',
    numericValue: 0,
    bypassQuietHours: false,
    maxRetries: 1,
    retryDelayMinutes: 60,
  },
  normal: {
    label: 'Normal',
    description: 'Standard notification',
    numericValue: 1,
    bypassQuietHours: false,
    maxRetries: 3,
    retryDelayMinutes: 30,
  },
  high: {
    label: 'High',
    description: 'Important notification',
    numericValue: 2,
    bypassQuietHours: false,
    maxRetries: 5,
    retryDelayMinutes: 15,
  },
  critical: {
    label: 'Critical',
    description: 'Urgent notification - bypasses quiet hours',
    numericValue: 3,
    bypassQuietHours: true,
    maxRetries: 10,
    retryDelayMinutes: 5,
  },
}

export class NotificationPriority {
  private readonly _value: NotificationPriorityType

  private constructor(value: NotificationPriorityType) {
    this._value = value
  }

  get value(): NotificationPriorityType {
    return this._value
  }

  get metadata(): PriorityMetadata {
    return PRIORITY_METADATA[this._value]
  }

  get label(): string {
    return this.metadata.label
  }

  get numericValue(): number {
    return this.metadata.numericValue
  }

  get bypassQuietHours(): boolean {
    return this.metadata.bypassQuietHours
  }

  get maxRetries(): number {
    return this.metadata.maxRetries
  }

  get retryDelayMinutes(): number {
    return this.metadata.retryDelayMinutes
  }

  static create(value: string): Result<NotificationPriority, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Priority is required', 'priority'))
    }

    const normalized = value.toLowerCase().trim() as NotificationPriorityType

    if (!PRIORITY_LEVELS.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid priority: ${value}. Valid priorities: ${PRIORITY_LEVELS.join(', ')}`,
          'priority'
        )
      )
    }

    return Result.ok(new NotificationPriority(normalized))
  }

  /**
   * Create from string (alias for create, for mapper compatibility)
   */
  static fromString(value: string): Result<NotificationPriority, ValidationError> {
    return NotificationPriority.create(value)
  }

  // Factory methods
  static low(): NotificationPriority {
    return new NotificationPriority('low')
  }

  static normal(): NotificationPriority {
    return new NotificationPriority('normal')
  }

  static high(): NotificationPriority {
    return new NotificationPriority('high')
  }

  static critical(): NotificationPriority {
    return new NotificationPriority('critical')
  }

  // Predicates
  isLow(): boolean {
    return this._value === 'low'
  }

  isNormal(): boolean {
    return this._value === 'normal'
  }

  isHigh(): boolean {
    return this._value === 'high'
  }

  isCritical(): boolean {
    return this._value === 'critical'
  }

  isHigherThan(other: NotificationPriority): boolean {
    return this.numericValue > other.numericValue
  }

  isLowerThan(other: NotificationPriority): boolean {
    return this.numericValue < other.numericValue
  }

  equals(other: NotificationPriority): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
