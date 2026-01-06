/**
 * VerificationStatus Value Object
 *
 * Represents the current state of a verification process.
 * Defines valid state transitions.
 */

export type VerificationStatusType =
  | 'pending'
  | 'in_progress'
  | 'ai_complete'
  | 'bank_complete'
  | 'identity_complete'
  | 'verified'
  | 'rejected'
  | 'expired'
  | 'cancelled'

interface StatusConfig {
  name: string
  description: string
  isFinal: boolean
  canTransitionTo: VerificationStatusType[]
}

const STATUS_CONFIGS: Record<VerificationStatusType, StatusConfig> = {
  pending: {
    name: 'Pending',
    description: 'Waiting to start verification',
    isFinal: false,
    canTransitionTo: ['in_progress', 'cancelled'],
  },
  in_progress: {
    name: 'In Progress',
    description: 'Verification is being processed',
    isFinal: false,
    canTransitionTo: ['ai_complete', 'rejected', 'cancelled'],
  },
  ai_complete: {
    name: 'AI Analysis Complete',
    description: 'AI analysis completed, awaiting further verification',
    isFinal: false,
    canTransitionTo: ['bank_complete', 'verified', 'rejected', 'cancelled'],
  },
  bank_complete: {
    name: 'Bank Verification Complete',
    description: 'Bank data verified, awaiting identity verification',
    isFinal: false,
    canTransitionTo: ['identity_complete', 'verified', 'rejected', 'cancelled'],
  },
  identity_complete: {
    name: 'Identity Verification Complete',
    description: 'All verification steps completed',
    isFinal: false,
    canTransitionTo: ['verified', 'rejected'],
  },
  verified: {
    name: 'Verified',
    description: 'Verification successful',
    isFinal: true,
    canTransitionTo: ['expired'],
  },
  rejected: {
    name: 'Rejected',
    description: 'Verification failed',
    isFinal: true,
    canTransitionTo: [],
  },
  expired: {
    name: 'Expired',
    description: 'Verification has expired',
    isFinal: true,
    canTransitionTo: [],
  },
  cancelled: {
    name: 'Cancelled',
    description: 'Verification was cancelled',
    isFinal: true,
    canTransitionTo: [],
  },
}

export class VerificationStatus {
  private readonly _type: VerificationStatusType
  private readonly _config: StatusConfig

  private constructor(type: VerificationStatusType) {
    this._type = type
    this._config = STATUS_CONFIGS[type]
  }

  get value(): VerificationStatusType {
    return this._type
  }

  get name(): string {
    return this._config.name
  }

  get description(): string {
    return this._config.description
  }

  /**
   * Check if this is a final state (no more transitions allowed)
   */
  isFinal(): boolean {
    return this._config.isFinal
  }

  /**
   * Check if verification is still in progress
   */
  isActive(): boolean {
    return !this._config.isFinal
  }

  /**
   * Check if verification was successful
   */
  isSuccessful(): boolean {
    return this._type === 'verified'
  }

  /**
   * Check if verification failed
   */
  isFailed(): boolean {
    return this._type === 'rejected'
  }

  /**
   * Check if verification is rejected (alias for isFailed)
   */
  isRejected(): boolean {
    return this._type === 'rejected'
  }

  /**
   * Check if verification is pending
   */
  isPending(): boolean {
    return this._type === 'pending'
  }

  /**
   * Check if verification is in progress
   */
  isInProgress(): boolean {
    return this._type === 'in_progress'
  }

  /**
   * Check if can transition to a new status
   */
  canTransitionTo(newStatus: VerificationStatus): boolean {
    return this._config.canTransitionTo.includes(newStatus._type)
  }

  /**
   * Get allowed transitions from current state
   */
  allowedTransitions(): VerificationStatusType[] {
    return [...this._config.canTransitionTo]
  }

  // Static instances
  static readonly PENDING = new VerificationStatus('pending')
  static readonly IN_PROGRESS = new VerificationStatus('in_progress')
  static readonly AI_COMPLETE = new VerificationStatus('ai_complete')
  static readonly BANK_COMPLETE = new VerificationStatus('bank_complete')
  static readonly IDENTITY_COMPLETE = new VerificationStatus('identity_complete')
  static readonly VERIFIED = new VerificationStatus('verified')
  static readonly REJECTED = new VerificationStatus('rejected')
  static readonly EXPIRED = new VerificationStatus('expired')
  static readonly CANCELLED = new VerificationStatus('cancelled')

  static fromString(value: string): VerificationStatus {
    const status = Object.values(STATUS_CONFIGS).find(
      (_, index) => Object.keys(STATUS_CONFIGS)[index] === value
    )
    if (!status) {
      throw new Error(`Invalid verification status: ${value}`)
    }
    return new VerificationStatus(value as VerificationStatusType)
  }

  equals(other: VerificationStatus): boolean {
    return this._type === other._type
  }

  toString(): string {
    return this._type
  }

  toJSON(): VerificationStatusType {
    return this._type
  }
}
