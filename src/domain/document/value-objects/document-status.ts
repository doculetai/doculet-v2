/**
 * DocumentStatus Value Object
 *
 * Represents the lifecycle status of a document with state machine validation.
 * Documents progress through: draft → uploaded → processing → analyzed → verified/rejected/expired
 */

import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError } from '@/domain/shared/errors'

/**
 * Document status values
 */
export const DOCUMENT_STATUSES = [
  'draft',        // Initial state, file selected but not uploaded
  'uploading',    // File upload in progress
  'uploaded',     // File successfully uploaded to storage
  'processing',   // AI/bank verification in progress
  'analyzed',     // Analysis complete, awaiting verification tier
  'verified',     // Full verification complete
  'rejected',     // Verification failed (fraud, invalid, etc.)
  'expired',      // Document validity period ended
  'archived',     // Document archived by user
] as const

export type DocumentStatusType = (typeof DOCUMENT_STATUSES)[number]

/**
 * Valid state transitions
 */
const VALID_TRANSITIONS: Record<DocumentStatusType, readonly DocumentStatusType[]> = {
  draft: ['uploading', 'archived'],
  uploading: ['uploaded', 'draft'], // Can go back to draft on upload failure
  uploaded: ['processing', 'archived'],
  processing: ['analyzed', 'rejected', 'uploaded'], // Can re-upload if processing fails
  analyzed: ['verified', 'rejected', 'processing'], // Can re-process
  verified: ['expired', 'archived'],
  rejected: ['uploaded', 'archived'], // Can re-upload after rejection
  expired: ['uploaded', 'archived'], // Can re-upload after expiry
  archived: [], // Terminal state
}

/**
 * Status metadata
 */
interface StatusMetadata {
  readonly label: string
  readonly description: string
  readonly isTerminal: boolean
  readonly canShare: boolean
  readonly canDelete: boolean
  readonly color: 'gray' | 'blue' | 'yellow' | 'green' | 'red' | 'purple'
}

const STATUS_METADATA: Record<DocumentStatusType, StatusMetadata> = {
  draft: {
    label: 'Draft',
    description: 'Document selected, pending upload',
    isTerminal: false,
    canShare: false,
    canDelete: true,
    color: 'gray',
  },
  uploading: {
    label: 'Uploading',
    description: 'File upload in progress',
    isTerminal: false,
    canShare: false,
    canDelete: false,
    color: 'blue',
  },
  uploaded: {
    label: 'Uploaded',
    description: 'File uploaded, ready for verification',
    isTerminal: false,
    canShare: false,
    canDelete: true,
    color: 'blue',
  },
  processing: {
    label: 'Processing',
    description: 'Verification in progress',
    isTerminal: false,
    canShare: false,
    canDelete: false,
    color: 'yellow',
  },
  analyzed: {
    label: 'Analyzed',
    description: 'Analysis complete, pending final verification',
    isTerminal: false,
    canShare: true,
    canDelete: true,
    color: 'yellow',
  },
  verified: {
    label: 'Verified',
    description: 'Document fully verified',
    isTerminal: false,
    canShare: true,
    canDelete: false, // Cannot delete verified docs
    color: 'green',
  },
  rejected: {
    label: 'Rejected',
    description: 'Verification failed',
    isTerminal: false,
    canShare: false,
    canDelete: true,
    color: 'red',
  },
  expired: {
    label: 'Expired',
    description: 'Verification has expired',
    isTerminal: false,
    canShare: false,
    canDelete: true,
    color: 'purple',
  },
  archived: {
    label: 'Archived',
    description: 'Document archived by user',
    isTerminal: true,
    canShare: false,
    canDelete: true,
    color: 'gray',
  },
}

export class DocumentStatus {
  private readonly _value: DocumentStatusType

  private constructor(value: DocumentStatusType) {
    this._value = value
  }

  get value(): DocumentStatusType {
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

  get canShare(): boolean {
    return this.metadata.canShare
  }

  get canDelete(): boolean {
    return this.metadata.canDelete
  }

  get color(): StatusMetadata['color'] {
    return this.metadata.color
  }

  /**
   * Create from string value
   */
  static create(value: string): Result<DocumentStatus, ValidationError> {
    if (!value || typeof value !== 'string') {
      return Result.fail(new ValidationError('Status is required', 'status'))
    }

    const normalized = value.toLowerCase().trim() as DocumentStatusType

    if (!DOCUMENT_STATUSES.includes(normalized)) {
      return Result.fail(
        new ValidationError(
          `Invalid status: ${value}. Valid statuses: ${DOCUMENT_STATUSES.join(', ')}`,
          'status'
        )
      )
    }

    return Result.ok(new DocumentStatus(normalized))
  }

  /**
   * Factory methods for common statuses
   */
  static draft(): DocumentStatus {
    return new DocumentStatus('draft')
  }

  static uploading(): DocumentStatus {
    return new DocumentStatus('uploading')
  }

  static uploaded(): DocumentStatus {
    return new DocumentStatus('uploaded')
  }

  static processing(): DocumentStatus {
    return new DocumentStatus('processing')
  }

  static analyzed(): DocumentStatus {
    return new DocumentStatus('analyzed')
  }

  static verified(): DocumentStatus {
    return new DocumentStatus('verified')
  }

  static rejected(): DocumentStatus {
    return new DocumentStatus('rejected')
  }

  static expired(): DocumentStatus {
    return new DocumentStatus('expired')
  }

  static archived(): DocumentStatus {
    return new DocumentStatus('archived')
  }

  /**
   * Check if transition to target status is valid
   */
  canTransitionTo(target: DocumentStatus): boolean {
    return VALID_TRANSITIONS[this._value].includes(target._value)
  }

  /**
   * Get all valid next statuses
   */
  getValidTransitions(): DocumentStatus[] {
    return VALID_TRANSITIONS[this._value].map(
      (status) => new DocumentStatus(status)
    )
  }

  /**
   * Attempt to transition to new status
   */
  transitionTo(
    target: DocumentStatus
  ): Result<DocumentStatus, InvalidStateTransitionError> {
    if (!this.canTransitionTo(target)) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._value,
          target._value,
          `Cannot transition document from ${this._value} to ${target._value}. Valid transitions: ${VALID_TRANSITIONS[this._value].join(', ') || 'none'}`
        )
      )
    }

    return Result.ok(target)
  }

  /**
   * Status predicates
   */
  isDraft(): boolean {
    return this._value === 'draft'
  }

  isUploading(): boolean {
    return this._value === 'uploading'
  }

  isUploaded(): boolean {
    return this._value === 'uploaded'
  }

  isProcessing(): boolean {
    return this._value === 'processing'
  }

  isAnalyzed(): boolean {
    return this._value === 'analyzed'
  }

  isVerified(): boolean {
    return this._value === 'verified'
  }

  isRejected(): boolean {
    return this._value === 'rejected'
  }

  isExpired(): boolean {
    return this._value === 'expired'
  }

  isArchived(): boolean {
    return this._value === 'archived'
  }

  /**
   * Check if document is in a shareable state
   */
  isShareable(): boolean {
    return ['analyzed', 'verified'].includes(this._value)
  }

  /**
   * Check if document is in an active verification state
   */
  isInVerification(): boolean {
    return ['uploading', 'uploaded', 'processing', 'analyzed'].includes(
      this._value
    )
  }

  /**
   * Check if document verification is complete (success or failure)
   */
  isVerificationComplete(): boolean {
    return ['verified', 'rejected'].includes(this._value)
  }

  /**
   * Check if document is pending (not yet verified or rejected)
   */
  isPending(): boolean {
    return ['draft', 'uploading', 'uploaded', 'processing', 'analyzed'].includes(this._value)
  }

  equals(other: DocumentStatus): boolean {
    return this._value === other._value
  }

  toString(): string {
    return this._value
  }

  toJSON(): string {
    return this._value
  }
}
