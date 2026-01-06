/**
 * CombinedVerificationStatus Value Object
 *
 * Represents the current state of a combined verification.
 */

export type CombinedVerificationStatusType =
  | 'pending'
  | 'partial'
  | 'complete'
  | 'certificate_generated'

interface StatusConfig {
  name: string
  description: string
  isFinal: boolean
  canTransitionTo: CombinedVerificationStatusType[]
}

const STATUS_CONFIGS: Record<CombinedVerificationStatusType, StatusConfig> = {
  pending: {
    name: 'Pending',
    description: 'Waiting for documents from all parties',
    isFinal: false,
    canTransitionTo: ['partial', 'complete'],
  },
  partial: {
    name: 'Partial',
    description: 'Some parties have verified documents',
    isFinal: false,
    canTransitionTo: ['complete', 'certificate_generated'],
  },
  complete: {
    name: 'Complete',
    description: 'All parties have verified documents',
    isFinal: false,
    canTransitionTo: ['certificate_generated'],
  },
  certificate_generated: {
    name: 'Certificate Generated',
    description: 'Combined certificate has been generated',
    isFinal: true,
    canTransitionTo: [],
  },
}

export class CombinedVerificationStatus {
  private readonly _type: CombinedVerificationStatusType
  private readonly _config: StatusConfig

  private constructor(type: CombinedVerificationStatusType) {
    this._type = type
    this._config = STATUS_CONFIGS[type]
  }

  get value(): CombinedVerificationStatusType {
    return this._type
  }

  get name(): string {
    return this._config.name
  }

  get description(): string {
    return this._config.description
  }

  isFinal(): boolean {
    return this._config.isFinal
  }

  isComplete(): boolean {
    return this._type === 'complete' || this._type === 'certificate_generated'
  }

  canTransitionTo(newStatus: CombinedVerificationStatus): boolean {
    return this._config.canTransitionTo.includes(newStatus._type)
  }

  // Static instances
  static readonly PENDING = new CombinedVerificationStatus('pending')
  static readonly PARTIAL = new CombinedVerificationStatus('partial')
  static readonly COMPLETE = new CombinedVerificationStatus('complete')
  static readonly CERTIFICATE_GENERATED = new CombinedVerificationStatus('certificate_generated')

  static fromString(value: string): CombinedVerificationStatus {
    if (
      value === 'pending' ||
      value === 'partial' ||
      value === 'complete' ||
      value === 'certificate_generated'
    ) {
      return new CombinedVerificationStatus(value)
    }
    throw new Error(`Invalid combined verification status: ${value}`)
  }

  equals(other: CombinedVerificationStatus): boolean {
    return this._type === other._type
  }

  toString(): string {
    return this._type
  }

  toJSON(): CombinedVerificationStatusType {
    return this._type
  }
}

