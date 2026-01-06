/**
 * BankAccountStatus Value Object
 *
 * Represents the connection status of a linked bank account.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

export const BANK_ACCOUNT_STATUSES = [
  'pending',           // Connection initiated, awaiting completion
  'linked',            // Connected and working (alias: active)
  'active',            // Alias for linked - connected and working
  'disconnected',      // User disconnected the account
  'failed',            // Connection failed
  'reauth_required',   // Requires re-authorization
  'error',             // Connection error
] as const

export type BankAccountStatusType = (typeof BANK_ACCOUNT_STATUSES)[number]

const VALID_TRANSITIONS: Record<BankAccountStatusType, readonly BankAccountStatusType[]> = {
  pending: ['linked', 'active', 'failed', 'disconnected', 'error'],
  linked: ['disconnected', 'failed', 'reauth_required', 'error'],
  active: ['disconnected', 'failed', 'reauth_required', 'error'], // Alias for linked
  disconnected: ['pending'], // Can re-initiate connection
  failed: ['pending', 'disconnected'], // Can retry or disconnect
  reauth_required: ['active', 'linked', 'disconnected', 'error', 'failed'],
  error: ['pending', 'disconnected', 'reauth_required'],
}

interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly canFetch: boolean
  readonly needsAction: boolean
  readonly color: 'green' | 'gray' | 'yellow' | 'red'
}

const STATUS_METADATA: Record<BankAccountStatusType, StatusMetadata> = {
  pending: {
    label: 'Pending',
    description: 'Connection in progress',
    canFetch: false,
    needsAction: true,
    color: 'yellow',
  },
  linked: {
    label: 'Connected',
    description: 'Account is connected and working',
    canFetch: true,
    needsAction: false,
    color: 'green',
  },
  active: {
    label: 'Active',
    description: 'Account is connected and working',
    canFetch: true,
    needsAction: false,
    color: 'green',
  },
  disconnected: {
    label: 'Disconnected',
    description: 'Account has been disconnected',
    canFetch: false,
    needsAction: false,
    color: 'gray',
  },
  failed: {
    label: 'Failed',
    description: 'Unable to connect to account',
    canFetch: false,
    needsAction: true,
    color: 'red',
  },
  reauth_required: {
    label: 'Re-authorization Required',
    description: 'Account requires re-authorization',
    canFetch: false,
    needsAction: true,
    color: 'yellow',
  },
  error: {
    label: 'Error',
    description: 'Connection error occurred',
    canFetch: false,
    needsAction: true,
    color: 'red',
  },
}

export class BankAccountStatus {
  private readonly _value: BankAccountStatusType

  private constructor(value: BankAccountStatusType) {
    this._value = value
  }

  get value(): BankAccountStatusType {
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

  get canFetch(): boolean {
    return this.metadata.canFetch
  }

  get needsAction(): boolean {
    return this.metadata.needsAction
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  static create(value: string): Result<BankAccountStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as BankAccountStatusType

    if (!BANK_ACCOUNT_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${BANK_ACCOUNT_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new BankAccountStatus(normalized))
  }

  /**
   * Create from string (alias for create, for mapper compatibility)
   */
  static fromString(value: string): Result<BankAccountStatus, ValidationError> {
    return BankAccountStatus.create(value)
  }

  /**
   * Create BankAccountStatus from trusted source (e.g., database)
   * Bypasses validation for performance
   */
  static fromTrusted(value: string): BankAccountStatus {
    return new BankAccountStatus(value as BankAccountStatusType)
  }

  // Factory methods
  static pending(): BankAccountStatus {
    return new BankAccountStatus('pending')
  }

  static linked(): BankAccountStatus {
    return new BankAccountStatus('linked')
  }

  static disconnected(): BankAccountStatus {
    return new BankAccountStatus('disconnected')
  }

  static failed(): BankAccountStatus {
    return new BankAccountStatus('failed')
  }

  static active(): BankAccountStatus {
    return new BankAccountStatus('active')
  }

  static reauthRequired(): BankAccountStatus {
    return new BankAccountStatus('reauth_required')
  }

  static error(): BankAccountStatus {
    return new BankAccountStatus('error')
  }

  canTransitionTo(target: BankAccountStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  transitionTo(target: BankAccountStatus): Result<BankAccountStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition bank account from ${this._value} to ${target._value}`
        )
      )
    }
    return Result.ok(target)
  }

  // Predicates
  isPending(): boolean {
    return this._value === 'pending'
  }

  isLinked(): boolean {
    return this._value === 'linked'
  }

  isDisconnected(): boolean {
    return this._value === 'disconnected'
  }

  isFailed(): boolean {
    return this._value === 'failed'
  }

  isActive(): boolean {
    return this._value === 'active' || this._value === 'linked'
  }

  isReauthRequired(): boolean {
    return this._value === 'reauth_required'
  }

  isError(): boolean {
    return this._value === 'error'
  }

  equals(other: BankAccountStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
