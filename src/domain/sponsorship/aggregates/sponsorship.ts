/**
 * Sponsorship Aggregate Root
 *
 * Manages the lifecycle of a student-sponsor relationship.
 *
 * Invariants:
 * - A sponsorship must have both a student and sponsor
 * - Status transitions must follow the state machine
 * - Commitment amount must be non-negative
 * - Only active sponsorships can be updated
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { SponsorshipId } from '../value-objects/sponsorship-id'
import { SponsorshipStatus } from '../value-objects/sponsorship-status'
import { SponsorRelationship } from '../value-objects/sponsor-relationship'
import { CommitmentAmount } from '../value-objects/commitment-amount'
import { CommitmentPeriod } from '../value-objects/commitment-period'
import { FraudCheckStatus } from '../value-objects/fraud-check-status'
import {
  SponsorshipCreatedEvent,
  SponsorshipAcceptedEvent,
  SponsorshipDeclinedEvent,
  SponsorshipRevokedEvent,
  SponsorshipStatusChangedEvent,
  CommitmentUpdatedEvent,
} from '../events/sponsorship-events'

interface CreateSponsorshipProps {
  studentId: UserId
  sponsorId: UserId
  relationship: SponsorRelationship
  commitmentAmount?: CommitmentAmount
  commitmentPeriod?: CommitmentPeriod
  invitationId?: string
  notes?: string
}

interface ReconstitutedSponsorshipProps {
  id: SponsorshipId
  studentId: UserId
  sponsorId: UserId
  relationship: SponsorRelationship
  status: SponsorshipStatus
  commitmentAmount: CommitmentAmount | null
  commitmentPeriod: CommitmentPeriod | null
  fraudStatus: FraudCheckStatus
  invitationId: string | null
  notes: string | null
  auditInfo: AuditInfo
  version: number
}

export class Sponsorship extends AggregateRoot<SponsorshipId> {
  private _studentId: UserId
  private _sponsorId: UserId
  private _relationship: SponsorRelationship
  private _status: SponsorshipStatus
  private _commitmentAmount: CommitmentAmount | null
  private _commitmentPeriod: CommitmentPeriod | null
  private _fraudStatus: FraudCheckStatus
  private _invitationId: string | null
  private _notes: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Sponsorship'
  }

  private constructor(
    id: SponsorshipId,
    props: {
      studentId: UserId
      sponsorId: UserId
      relationship: SponsorRelationship
      status: SponsorshipStatus
      commitmentAmount: CommitmentAmount | null
      commitmentPeriod: CommitmentPeriod | null
      fraudStatus: FraudCheckStatus
      invitationId: string | null
      notes: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._studentId = props.studentId
    this._sponsorId = props.sponsorId
    this._relationship = props.relationship
    this._status = props.status
    this._commitmentAmount = props.commitmentAmount
    this._commitmentPeriod = props.commitmentPeriod
    this._fraudStatus = props.fraudStatus
    this._invitationId = props.invitationId
    this._notes = props.notes
    this._auditInfo = props.auditInfo
  }

  // Getters
  get studentId(): UserId { return this._studentId }
  get sponsorId(): UserId { return this._sponsorId }
  get relationship(): SponsorRelationship { return this._relationship }
  get status(): SponsorshipStatus { return this._status }
  get commitmentAmount(): CommitmentAmount | null { return this._commitmentAmount }
  get commitmentPeriod(): CommitmentPeriod | null { return this._commitmentPeriod }
  get fraudStatus(): FraudCheckStatus { return this._fraudStatus }
  get invitationId(): string | null { return this._invitationId }
  get notes(): string | null { return this._notes }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isActive(): boolean {
    return this._status.isAccepted()
  }

  get isFlagged(): boolean {
    return this._fraudStatus.isFlagged()
  }

  get commitment(): { amountCents: number; currency: string; period: string } | null {
    if (!this._commitmentAmount || !this._commitmentPeriod) {
      return null
    }
    return {
      amountCents: this._commitmentAmount.cents,
      currency: this._commitmentAmount.currency,
      period: this._commitmentPeriod.value,
    }
  }

  // Factory Methods
  static create(props: CreateSponsorshipProps): Result<Sponsorship, ValidationError> {
    if (props.studentId.equals(props.sponsorId)) {
      return Result.fail(new ValidationError('Student cannot sponsor themselves', 'sponsorId'))
    }

    const id = SponsorshipId.generate()
    const auditInfo = createAuditInfo(props.studentId.value)

    const sponsorship = new Sponsorship(id, {
      studentId: props.studentId,
      sponsorId: props.sponsorId,
      relationship: props.relationship,
      status: SponsorshipStatus.accepted(), // Created directly = accepted
      commitmentAmount: props.commitmentAmount ?? null,
      commitmentPeriod: props.commitmentPeriod ?? null,
      fraudStatus: FraudCheckStatus.pending(),
      invitationId: props.invitationId ?? null,
      notes: props.notes ?? null,
      auditInfo,
    })

    sponsorship.addDomainEvent(
      new SponsorshipCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Sponsorship',
        version: 0,
        studentId: props.studentId.value,
        sponsorId: props.sponsorId.value,
        relationship: props.relationship.value,
        commitmentAmountCents: props.commitmentAmount?.cents,
        commitmentPeriod: props.commitmentPeriod?.value,
      })
    )

    return Result.ok(sponsorship)
  }

  static reconstitute(props: ReconstitutedSponsorshipProps): Sponsorship {
    return new Sponsorship(
      props.id,
      {
        studentId: props.studentId,
        sponsorId: props.sponsorId,
        relationship: props.relationship,
        status: props.status,
        commitmentAmount: props.commitmentAmount,
        commitmentPeriod: props.commitmentPeriod,
        fraudStatus: props.fraudStatus,
        invitationId: props.invitationId,
        notes: props.notes,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  accept(invitationId?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(SponsorshipStatus.accepted())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    if (invitationId) {
      this._invitationId = invitationId
    }
    this._auditInfo = updateAuditInfo(this._auditInfo, this._sponsorId.value)

    this.addDomainEvent(
      new SponsorshipStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: this._sponsorId.value,
      })
    )

    this.addDomainEvent(
      new SponsorshipAcceptedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        studentId: this._studentId.value,
        sponsorId: this._sponsorId.value,
        acceptedAt: new Date(),
      })
    )

    return Result.ok(undefined)
  }

  decline(reason?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(SponsorshipStatus.declined())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._sponsorId.value)

    this.addDomainEvent(
      new SponsorshipStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: this._sponsorId.value,
      })
    )

    this.addDomainEvent(
      new SponsorshipDeclinedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        studentId: this._studentId.value,
        sponsorId: this._sponsorId.value,
        declinedAt: new Date(),
        reason,
      })
    )

    return Result.ok(undefined)
  }

  revoke(revokedBy: string, reason?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(SponsorshipStatus.revoked())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, revokedBy)

    this.addDomainEvent(
      new SponsorshipStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: revokedBy,
      })
    )

    this.addDomainEvent(
      new SponsorshipRevokedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        studentId: this._studentId.value,
        sponsorId: this._sponsorId.value,
        revokedAt: new Date(),
        revokedBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  updateCommitment(
    amount: CommitmentAmount,
    period: CommitmentPeriod,
    updatedBy: string
  ): Result<void, GenericDomainError> {
    if (!this._status.isActive) {
      return Result.fail(
        new GenericDomainError('Sponsorship', 'Can only update commitment on active sponsorships')
      )
    }

    const previousAmount = this._commitmentAmount?.cents
    const previousPeriod = this._commitmentPeriod?.value

    this._commitmentAmount = amount
    this._commitmentPeriod = period
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)

    this.addDomainEvent(
      new CommitmentUpdatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Sponsorship',
        version: this.version,
        previousAmountCents: previousAmount,
        newAmountCents: amount.cents,
        previousPeriod,
        newPeriod: period.value,
        updatedBy,
      })
    )

    return Result.ok(undefined)
  }

  updateFraudStatus(status: FraudCheckStatus): void {
    this._fraudStatus = status
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  updateNotes(notes: string | null, updatedBy: string): void {
    this._notes = notes
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)
  }

  addNotes(notes: string, updatedBy: string): void {
    this._notes = this._notes ? `${this._notes}\n${notes}` : notes
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)
  }

  // Queries
  canBeRevoked(): boolean {
    return this._status.isAccepted() || this._status.isPending()
  }

  hasCommitment(): boolean {
    return this._commitmentAmount !== null && !this._commitmentAmount.isZero()
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      studentId: this._studentId.value,
      sponsorId: this._sponsorId.value,
      relationship: this._relationship.value,
      status: this._status.value,
      commitmentAmount: this._commitmentAmount?.toJSON() ?? null,
      commitmentPeriod: this._commitmentPeriod?.value ?? null,
      fraudStatus: this._fraudStatus.value,
      invitationId: this._invitationId,
      notes: this._notes,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
