/**
 * Attestation Aggregate Root
 *
 * Manages sponsor attestations on documents.
 * A sponsor can attest to the validity of a student's financial document.
 *
 * Invariants:
 * - Attestation must reference a valid sponsorship and document
 * - Only the sponsor can sign their attestation
 * - Status transitions must follow the state machine
 * - Signed attestations are immutable
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { AttestationId } from '../value-objects/attestation-id'
import { SponsorshipId } from '../value-objects/sponsorship-id'
import { AttestationStatus } from '../value-objects/attestation-status'
import { FraudCheckStatus } from '../value-objects/fraud-check-status'
import {
  AttestationCreatedEvent,
  AttestationSignedEvent,
  AttestationApprovedEvent,
  AttestationFraudFlaggedEvent,
  AttestationRejectedEvent,
  AttestationExpiredEvent,
  AttestationStatusChangedEvent,
} from '../events/attestation-events'

const DEFAULT_EXPIRY_DAYS = 30

interface CreateAttestationProps {
  sponsorshipId: SponsorshipId
  documentId: string
  sponsorId: UserId
  studentId: UserId
  expiryDays?: number
}

interface ReconstitutedAttestationProps {
  id: AttestationId
  sponsorshipId: SponsorshipId
  documentId: string
  sponsorId: UserId
  studentId: UserId
  status: AttestationStatus
  fraudStatus: FraudCheckStatus
  signedAt: Date | null
  signatureIp: string | null
  expiresAt: Date
  reviewedBy: string | null
  reviewedAt: Date | null
  reviewNotes: string | null
  flagReasons: string[]
  riskScore: number | null
  auditInfo: AuditInfo
  version: number
}

export class Attestation extends AggregateRoot<AttestationId> {
  private _sponsorshipId: SponsorshipId
  private _documentId: string
  private _sponsorId: UserId
  private _studentId: UserId
  private _status: AttestationStatus
  private _fraudStatus: FraudCheckStatus
  private _signedAt: Date | null
  private _signatureIp: string | null
  private _expiresAt: Date
  private _reviewedBy: string | null
  private _reviewedAt: Date | null
  private _reviewNotes: string | null
  private _flagReasons: string[]
  private _riskScore: number | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Attestation'
  }

  private constructor(
    id: AttestationId,
    props: {
      sponsorshipId: SponsorshipId
      documentId: string
      sponsorId: UserId
      studentId: UserId
      status: AttestationStatus
      fraudStatus: FraudCheckStatus
      signedAt: Date | null
      signatureIp: string | null
      expiresAt: Date
      reviewedBy: string | null
      reviewedAt: Date | null
      reviewNotes: string | null
      flagReasons: string[]
      riskScore: number | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._sponsorshipId = props.sponsorshipId
    this._documentId = props.documentId
    this._sponsorId = props.sponsorId
    this._studentId = props.studentId
    this._status = props.status
    this._fraudStatus = props.fraudStatus
    this._signedAt = props.signedAt
    this._signatureIp = props.signatureIp
    this._expiresAt = props.expiresAt
    this._reviewedBy = props.reviewedBy
    this._reviewedAt = props.reviewedAt
    this._reviewNotes = props.reviewNotes
    this._flagReasons = props.flagReasons
    this._riskScore = props.riskScore
    this._auditInfo = props.auditInfo
  }

  // Getters
  get sponsorshipId(): SponsorshipId { return this._sponsorshipId }
  get documentId(): string { return this._documentId }
  get sponsorId(): UserId { return this._sponsorId }
  get studentId(): UserId { return this._studentId }
  get status(): AttestationStatus { return this._status }
  get fraudStatus(): FraudCheckStatus { return this._fraudStatus }
  get signedAt(): Date | null { return this._signedAt }
  get signatureIp(): string | null { return this._signatureIp }
  get expiresAt(): Date { return this._expiresAt }
  get reviewedBy(): string | null { return this._reviewedBy }
  get reviewedAt(): Date | null { return this._reviewedAt }
  get reviewNotes(): string | null { return this._reviewNotes }
  get flagReasons(): readonly string[] { return this._flagReasons }
  get riskScore(): number | null { return this._riskScore }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isExpired(): boolean {
    return this._status.isPending() && new Date() > this._expiresAt
  }

  get isSigned(): boolean {
    return this._status.isSigned() || this._status.isApproved()
  }

  get isValid(): boolean {
    return this._status.isApproved()
  }

  get needsReview(): boolean {
    return this._status.needsReview()
  }

  get isApproved(): boolean {
    return this._status.isApproved()
  }

  get isRejected(): boolean {
    return this._status.isRejected()
  }

  get isFlagged(): boolean {
    return this._status.isFlagged()
  }

  get signatureType(): 'electronic' | 'digital' | null {
    return this._signedAt ? 'electronic' : null
  }

  get signatureData(): string | null {
    return null // Placeholder - implement based on actual signature storage
  }

  get ipAddress(): string | null {
    return this._signatureIp
  }

  get createdAt(): Date {
    return this._auditInfo.createdAt
  }

  get updatedAt(): Date {
    return this._auditInfo.updatedAt
  }

  // Factory Methods
  static create(props: CreateAttestationProps): Result<Attestation, ValidationError> {
    const id = AttestationId.generate()
    const auditInfo = createAuditInfo(props.studentId.value)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + (props.expiryDays ?? DEFAULT_EXPIRY_DAYS))

    const attestation = new Attestation(id, {
      sponsorshipId: props.sponsorshipId,
      documentId: props.documentId,
      sponsorId: props.sponsorId,
      studentId: props.studentId,
      status: AttestationStatus.pending(),
      fraudStatus: FraudCheckStatus.pending(),
      signedAt: null,
      signatureIp: null,
      expiresAt,
      reviewedBy: null,
      reviewedAt: null,
      reviewNotes: null,
      flagReasons: [],
      riskScore: null,
      auditInfo,
    })

    attestation.addDomainEvent(
      new AttestationCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Attestation',
        version: 0,
        sponsorshipId: props.sponsorshipId.value,
        documentId: props.documentId,
        sponsorId: props.sponsorId.value,
        studentId: props.studentId.value,
      })
    )

    return Result.ok(attestation)
  }

  static reconstitute(props: ReconstitutedAttestationProps): Attestation {
    return new Attestation(
      props.id,
      {
        sponsorshipId: props.sponsorshipId,
        documentId: props.documentId,
        sponsorId: props.sponsorId,
        studentId: props.studentId,
        status: props.status,
        fraudStatus: props.fraudStatus,
        signedAt: props.signedAt,
        signatureIp: props.signatureIp,
        expiresAt: props.expiresAt,
        reviewedBy: props.reviewedBy,
        reviewedAt: props.reviewedAt,
        reviewNotes: props.reviewNotes,
        flagReasons: props.flagReasons,
        riskScore: props.riskScore,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  sign(sponsorId: string, ipAddress?: string): Result<void, GenericDomainError | InvalidStateTransitionError> {
    // Verify the signer is the sponsor
    if (sponsorId !== this._sponsorId.value) {
      return Result.fail(new GenericDomainError('Attestation', 'Only the sponsor can sign this attestation'))
    }

    if (this.isExpired) {
      this._status = AttestationStatus.expired()
      return Result.fail(new GenericDomainError('Attestation', 'Attestation request has expired'))
    }

    const transitionResult = this._status.transitionTo(AttestationStatus.signed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._signedAt = new Date()
    this._signatureIp = ipAddress ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, sponsorId)

    this.addDomainEvent(
      new AttestationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: sponsorId,
      })
    )

    this.addDomainEvent(
      new AttestationSignedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        sponsorId,
        documentId: this._documentId,
        signedAt: this._signedAt.toISOString(),
        ipAddress,
      })
    )

    return Result.ok(undefined)
  }

  approve(approvedBy: string, notes?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(AttestationStatus.approved())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._fraudStatus = FraudCheckStatus.passed()
    this._reviewedBy = approvedBy
    this._reviewedAt = new Date()
    this._reviewNotes = notes ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, approvedBy)

    this.addDomainEvent(
      new AttestationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: approvedBy,
      })
    )

    this.addDomainEvent(
      new AttestationApprovedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        approvedBy,
        documentId: this._documentId,
        notes,
      })
    )

    return Result.ok(undefined)
  }

  flagForFraud(flaggedBy: string, reasons: string[], riskScore?: number): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(AttestationStatus.flagged())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._fraudStatus = FraudCheckStatus.flagged()
    this._flagReasons = reasons
    this._riskScore = riskScore ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, flaggedBy)

    this.addDomainEvent(
      new AttestationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: flaggedBy,
      })
    )

    this.addDomainEvent(
      new AttestationFraudFlaggedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        documentId: this._documentId,
        flaggedBy,
        flagReasons: reasons,
        riskScore,
      })
    )

    return Result.ok(undefined)
  }

  reject(rejectedBy: string, reason: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(AttestationStatus.rejected())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._fraudStatus = FraudCheckStatus.blocked()
    this._reviewedBy = rejectedBy
    this._reviewedAt = new Date()
    this._reviewNotes = reason
    this._auditInfo = updateAuditInfo(this._auditInfo, rejectedBy)

    this.addDomainEvent(
      new AttestationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: rejectedBy,
      })
    )

    this.addDomainEvent(
      new AttestationRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        rejectedBy,
        documentId: this._documentId,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  markExpired(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(AttestationStatus.expired())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new AttestationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new AttestationExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Attestation',
        version: this.version,
        documentId: this._documentId,
        expiredAt: new Date().toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  // Queries
  checkExpiration(): boolean {
    if (this._status.isPending() && this.isExpired) {
      this.markExpired()
      return true
    }
    return false
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      sponsorshipId: this._sponsorshipId.value,
      documentId: this._documentId,
      sponsorId: this._sponsorId.value,
      studentId: this._studentId.value,
      status: this._status.value,
      fraudStatus: this._fraudStatus.value,
      signedAt: this._signedAt?.toISOString() ?? null,
      signatureIp: this._signatureIp,
      expiresAt: this._expiresAt.toISOString(),
      reviewedBy: this._reviewedBy,
      reviewedAt: this._reviewedAt?.toISOString() ?? null,
      reviewNotes: this._reviewNotes,
      flagReasons: this._flagReasons,
      riskScore: this._riskScore,
      isExpired: this.isExpired,
      isSigned: this.isSigned,
      isValid: this.isValid,
      needsReview: this.needsReview,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
