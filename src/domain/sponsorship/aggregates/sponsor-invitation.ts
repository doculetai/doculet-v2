/**
 * SponsorInvitation Aggregate Root
 *
 * Manages the lifecycle of a sponsor invitation.
 *
 * Invariants:
 * - Token must be unique and secure
 * - Invitation expires after 7 days by default
 * - Can only be accepted/declined while pending
 * - Maximum 3 resend attempts
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Email } from '@/domain/shared/value-objects/email'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { InvitationId } from '../value-objects/invitation-id'
import { InvitationToken } from '../value-objects/invitation-token'
import { InvitationStatus } from '../value-objects/invitation-status'
import { SponsorRelationship } from '../value-objects/sponsor-relationship'
import {
  InvitationSentEvent,
  InvitationAcceptedEvent,
  InvitationDeclinedEvent,
  InvitationExpiredEvent,
  InvitationCancelledEvent,
  InvitationResentEvent,
  InvitationStatusChangedEvent,
} from '../events/invitation-events'

const DEFAULT_EXPIRY_DAYS = 7
const MAX_RESEND_COUNT = 3

interface CreateInvitationProps {
  studentId: UserId
  sponsorEmail: Email
  sponsorName?: string
  relationship: SponsorRelationship
  message?: string
  expiryDays?: number
}

interface ReconstitutedInvitationProps {
  id: InvitationId
  studentId: UserId
  sponsorEmail: Email
  sponsorName: string | null
  token: InvitationToken
  relationship: SponsorRelationship
  status: InvitationStatus
  message: string | null
  expiresAt: Date
  resendCount: number
  lastResentAt: Date | null
  acceptedBy: string | null
  acceptedAt: Date | null
  sponsorshipId: string | null
  auditInfo: AuditInfo
  version: number
}

export class SponsorInvitation extends AggregateRoot<InvitationId> {
  private _studentId: UserId
  private _sponsorEmail: Email
  private _sponsorName: string | null
  private _token: InvitationToken
  private _relationship: SponsorRelationship
  private _status: InvitationStatus
  private _message: string | null
  private _expiresAt: Date
  private _resendCount: number
  private _lastResentAt: Date | null
  private _acceptedBy: string | null
  private _acceptedAt: Date | null
  private _sponsorshipId: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'SponsorInvitation'
  }

  private constructor(
    id: InvitationId,
    props: {
      studentId: UserId
      sponsorEmail: Email
      sponsorName: string | null
      token: InvitationToken
      relationship: SponsorRelationship
      status: InvitationStatus
      message: string | null
      expiresAt: Date
      resendCount: number
      lastResentAt: Date | null
      acceptedBy: string | null
      acceptedAt: Date | null
      sponsorshipId: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._studentId = props.studentId
    this._sponsorEmail = props.sponsorEmail
    this._sponsorName = props.sponsorName
    this._token = props.token
    this._relationship = props.relationship
    this._status = props.status
    this._message = props.message
    this._expiresAt = props.expiresAt
    this._resendCount = props.resendCount
    this._lastResentAt = props.lastResentAt
    this._acceptedBy = props.acceptedBy
    this._acceptedAt = props.acceptedAt
    this._sponsorshipId = props.sponsorshipId
    this._auditInfo = props.auditInfo
  }

  // Getters
  get studentId(): UserId { return this._studentId }
  get sponsorEmail(): Email { return this._sponsorEmail }
  get sponsorName(): string | null { return this._sponsorName }
  get token(): InvitationToken { return this._token }
  get relationship(): SponsorRelationship { return this._relationship }
  get status(): InvitationStatus { return this._status }
  get message(): string | null { return this._message }
  get expiresAt(): Date { return this._expiresAt }
  get resendCount(): number { return this._resendCount }
  get lastResentAt(): Date | null { return this._lastResentAt }
  get acceptedBy(): string | null { return this._acceptedBy }
  get acceptedAt(): Date | null { return this._acceptedAt }
  get sponsorshipId(): string | null { return this._sponsorshipId }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isExpired(): boolean {
    return new Date() > this._expiresAt
  }

  get isPending(): boolean {
    return this._status.isPending() && !this.isExpired
  }

  get canResend(): boolean {
    return this._status.isPending() && this._resendCount < MAX_RESEND_COUNT
  }

  get isAccepted(): boolean {
    return this._status.isAccepted()
  }

  get isDeclined(): boolean {
    return this._status.isDeclined()
  }

  get commitment(): { amountCents: number; currency: string; period: string } | null {
    // Invitations don't have commitment information directly - it would come from the sponsorship
    return null
  }

  get declinedAt(): Date | null {
    // Return the last updated date if declined, otherwise null
    return this._status.isDeclined() ? this._auditInfo.updatedAt : null
  }

  get createdAt(): Date {
    return this._auditInfo.createdAt
  }

  // Factory Methods
  static create(props: CreateInvitationProps): Result<SponsorInvitation, ValidationError> {
    const id = InvitationId.generate()
    const token = InvitationToken.generate()
    const auditInfo = createAuditInfo(props.studentId.value)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + (props.expiryDays ?? DEFAULT_EXPIRY_DAYS))

    const invitation = new SponsorInvitation(id, {
      studentId: props.studentId,
      sponsorEmail: props.sponsorEmail,
      sponsorName: props.sponsorName ?? null,
      token,
      relationship: props.relationship,
      status: InvitationStatus.pending(),
      message: props.message ?? null,
      expiresAt,
      resendCount: 0,
      lastResentAt: null,
      acceptedBy: null,
      acceptedAt: null,
      sponsorshipId: null,
      auditInfo,
    })

    invitation.addDomainEvent(
      new InvitationSentEvent({
        aggregateId: id.value,
        aggregateType: 'SponsorInvitation',
        version: 0,
        studentId: props.studentId.value,
        sponsorEmail: props.sponsorEmail.value,
        relationship: props.relationship.value,
        expiresAt: expiresAt.toISOString(),
      })
    )

    return Result.ok(invitation)
  }

  static reconstitute(props: ReconstitutedInvitationProps): SponsorInvitation {
    return new SponsorInvitation(
      props.id,
      {
        studentId: props.studentId,
        sponsorEmail: props.sponsorEmail,
        sponsorName: props.sponsorName,
        token: props.token,
        relationship: props.relationship,
        status: props.status,
        message: props.message,
        expiresAt: props.expiresAt,
        resendCount: props.resendCount,
        lastResentAt: props.lastResentAt,
        acceptedBy: props.acceptedBy,
        acceptedAt: props.acceptedAt,
        sponsorshipId: props.sponsorshipId,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  accept(sponsorId: string, sponsorshipId: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this.isExpired) {
      // Mark as expired first
      this._status = InvitationStatus.expired()
      return Result.fail(new GenericDomainError('SponsorInvitation', 'Invitation has expired'))
    }

    const transitionResult = this._status.transitionTo(InvitationStatus.accepted())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._acceptedBy = sponsorId
    this._acceptedAt = new Date()
    this._sponsorshipId = sponsorshipId
    this._auditInfo = updateAuditInfo(this._auditInfo, sponsorId)

    this.addDomainEvent(
      new InvitationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new InvitationAcceptedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        studentId: this._studentId.value,
        sponsorId,
        sponsorEmail: this._sponsorEmail.value,
        sponsorshipId,
      })
    )

    return Result.ok(undefined)
  }

  decline(reason?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (this.isExpired) {
      this._status = InvitationStatus.expired()
      return Result.fail(new GenericDomainError('SponsorInvitation', 'Invitation has expired'))
    }

    const transitionResult = this._status.transitionTo(InvitationStatus.declined())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new InvitationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new InvitationDeclinedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        studentId: this._studentId.value,
        sponsorEmail: this._sponsorEmail.value,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  cancel(cancelledBy: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(InvitationStatus.cancelled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, cancelledBy)

    this.addDomainEvent(
      new InvitationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new InvitationCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        studentId: this._studentId.value,
        sponsorEmail: this._sponsorEmail.value,
        cancelledBy,
      })
    )

    return Result.ok(undefined)
  }

  markExpired(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(InvitationStatus.expired())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new InvitationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new InvitationExpiredEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        studentId: this._studentId.value,
        sponsorEmail: this._sponsorEmail.value,
        expiresAt: this._expiresAt.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  resend(expiryDays: number = DEFAULT_EXPIRY_DAYS): Result<void, GenericDomainError> {
    if (!this.canResend) {
      if (this._resendCount >= MAX_RESEND_COUNT) {
        return Result.fail(new GenericDomainError('SponsorInvitation', 'Maximum resend limit reached'))
      }
      return Result.fail(new GenericDomainError('SponsorInvitation', 'Can only resend pending invitations'))
    }

    const newExpiresAt = new Date()
    newExpiresAt.setDate(newExpiresAt.getDate() + expiryDays)

    this._expiresAt = newExpiresAt
    this._resendCount++
    this._lastResentAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new InvitationResentEvent({
        aggregateId: this._id.value,
        aggregateType: 'SponsorInvitation',
        version: this.version,
        studentId: this._studentId.value,
        sponsorEmail: this._sponsorEmail.value,
        resendCount: this._resendCount,
        newExpiresAt: newExpiresAt.toISOString(),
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
      studentId: this._studentId.value,
      sponsorEmail: this._sponsorEmail.value,
      sponsorName: this._sponsorName,
      token: this._token.value,
      relationship: this._relationship.value,
      status: this._status.value,
      message: this._message,
      expiresAt: this._expiresAt.toISOString(),
      resendCount: this._resendCount,
      lastResentAt: this._lastResentAt?.toISOString() ?? null,
      acceptedBy: this._acceptedBy,
      acceptedAt: this._acceptedAt?.toISOString() ?? null,
      sponsorshipId: this._sponsorshipId,
      isExpired: this.isExpired,
      canResend: this.canResend,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
