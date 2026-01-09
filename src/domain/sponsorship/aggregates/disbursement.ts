/**
 * Disbursement Aggregate Root
 *
 * Manages the lifecycle of a disbursement from sponsor to recipient.
 *
 * Invariants:
 * - Amount must be > 0
 * - Sponsor and recipient must be different
 * - Status transitions must follow the state machine
 * - Cannot modify completed/failed/cancelled/refunded disbursements
 * - Payment details can only be set when processing or completed
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { DisbursementId } from '../value-objects/disbursement-id'
import { DisbursementStatus } from '../value-objects/disbursement-status'
import { SponsorshipId } from '../value-objects/sponsorship-id'
import type { DisbursementPurposeType, DisbursementRecipientType } from '../events/disbursement-types'
// Import directly from split files to avoid re-export issues
import {
  DisbursementCreatedEvent,
  DisbursementApprovedEvent,
  DisbursementRejectedEvent,
  DisbursementProcessingEvent,
  DisbursementCompletedEvent,
  DisbursementFailedEvent,
} from '../events/disbursement-lifecycle-events'
import { DisbursementCancelledEvent, DisbursementRefundedEvent } from '../events/disbursement-action-events'
import { DisbursementStatusChangedEvent } from '../events/disbursement-status-events'

interface CreateDisbursementProps {
  sponsorId: UserId
  recipientId: UserId
  amountKobo: number
  currency: string
  purpose: DisbursementPurposeType
  recipientType: DisbursementRecipientType
  sponsorshipId?: SponsorshipId
  purposeDescription?: string
  notes?: string
  scheduledFor?: Date
  requiresApproval?: boolean
}

interface ReconstitutedDisbursementProps {
  id: DisbursementId
  sponsorId: UserId
  recipientId: UserId
  sponsorshipId: SponsorshipId | null
  amountKobo: number
  currency: string
  purpose: DisbursementPurposeType
  purposeDescription: string | null
  recipientType: DisbursementRecipientType
  status: DisbursementStatus
  requiresApproval: boolean
  approvedAt: Date | null
  approvedBy: string | null
  rejectionReason: string | null
  paymentMethod: string | null
  paymentReference: string | null
  transactionId: string | null
  bankAccountId: string | null
  bankName: string | null
  accountNumberLast4: string | null
  scheduledFor: Date | null
  processedAt: Date | null
  completedAt: Date | null
  failedAt: Date | null
  failureReason: string | null
  supportingDocuments: string[] | null
  notes: string | null
  auditInfo: AuditInfo
  version: number
}

export class Disbursement extends AggregateRoot<DisbursementId> {
  private _sponsorId: UserId
  private _recipientId: UserId
  private _sponsorshipId: SponsorshipId | null
  private _amountKobo: number
  private _currency: string
  private _purpose: DisbursementPurposeType
  private _purposeDescription: string | null
  private _recipientType: DisbursementRecipientType
  private _status: DisbursementStatus
  private _requiresApproval: boolean
  private _approvedAt: Date | null
  private _approvedBy: string | null
  private _rejectionReason: string | null
  private _paymentMethod: string | null
  private _paymentReference: string | null
  private _transactionId: string | null
  private _bankAccountId: string | null
  private _bankName: string | null
  private _accountNumberLast4: string | null
  private _scheduledFor: Date | null
  private _processedAt: Date | null
  private _completedAt: Date | null
  private _failedAt: Date | null
  private _failureReason: string | null
  private _supportingDocuments: string[] | null
  private _notes: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Disbursement'
  }

  private constructor(
    id: DisbursementId,
    props: {
      sponsorId: UserId
      recipientId: UserId
      sponsorshipId: SponsorshipId | null
      amountKobo: number
      currency: string
      purpose: DisbursementPurposeType
      purposeDescription: string | null
      recipientType: DisbursementRecipientType
      status: DisbursementStatus
      requiresApproval: boolean
      approvedAt: Date | null
      approvedBy: string | null
      rejectionReason: string | null
      paymentMethod: string | null
      paymentReference: string | null
      transactionId: string | null
      bankAccountId: string | null
      bankName: string | null
      accountNumberLast4: string | null
      scheduledFor: Date | null
      processedAt: Date | null
      completedAt: Date | null
      failedAt: Date | null
      failureReason: string | null
      supportingDocuments: string[] | null
      notes: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._sponsorId = props.sponsorId
    this._recipientId = props.recipientId
    this._sponsorshipId = props.sponsorshipId
    this._amountKobo = props.amountKobo
    this._currency = props.currency
    this._purpose = props.purpose
    this._purposeDescription = props.purposeDescription
    this._recipientType = props.recipientType
    this._status = props.status
    this._requiresApproval = props.requiresApproval
    this._approvedAt = props.approvedAt
    this._approvedBy = props.approvedBy
    this._rejectionReason = props.rejectionReason
    this._paymentMethod = props.paymentMethod
    this._paymentReference = props.paymentReference
    this._transactionId = props.transactionId
    this._bankAccountId = props.bankAccountId
    this._bankName = props.bankName
    this._accountNumberLast4 = props.accountNumberLast4
    this._scheduledFor = props.scheduledFor
    this._processedAt = props.processedAt
    this._completedAt = props.completedAt
    this._failedAt = props.failedAt
    this._failureReason = props.failureReason
    this._supportingDocuments = props.supportingDocuments
    this._notes = props.notes
    this._auditInfo = props.auditInfo
  }

  // Getters
  get sponsorId(): UserId { return this._sponsorId }
  get recipientId(): UserId { return this._recipientId }
  get sponsorshipId(): SponsorshipId | null { return this._sponsorshipId }
  get amountKobo(): number { return this._amountKobo }
  get currency(): string { return this._currency }
  get purpose(): DisbursementPurposeType { return this._purpose }
  get purposeDescription(): string | null { return this._purposeDescription }
  get recipientType(): DisbursementRecipientType { return this._recipientType }
  get status(): DisbursementStatus { return this._status }
  get requiresApproval(): boolean { return this._requiresApproval }
  get approvedAt(): Date | null { return this._approvedAt }
  get approvedBy(): string | null { return this._approvedBy }
  get rejectionReason(): string | null { return this._rejectionReason }
  get paymentMethod(): string | null { return this._paymentMethod }
  get paymentReference(): string | null { return this._paymentReference }
  get transactionId(): string | null { return this._transactionId }
  get bankAccountId(): string | null { return this._bankAccountId }
  get bankName(): string | null { return this._bankName }
  get accountNumberLast4(): string | null { return this._accountNumberLast4 }
  get scheduledFor(): Date | null { return this._scheduledFor }
  get processedAt(): Date | null { return this._processedAt }
  get completedAt(): Date | null { return this._completedAt }
  get failedAt(): Date | null { return this._failedAt }
  get failureReason(): string | null { return this._failureReason }
  get supportingDocuments(): string[] | null { return this._supportingDocuments }
  get notes(): string | null { return this._notes }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isTerminal(): boolean {
    return this._status.isTerminal
  }

  get canBeModified(): boolean {
    return !this.isTerminal
  }

  // Factory Methods
  static create(props: CreateDisbursementProps): Result<Disbursement, ValidationError> {
    // Validate invariants
    if (props.amountKobo <= 0) {
      return Result.fail(new ValidationError('Amount must be greater than zero', 'amountKobo'))
    }

    if (props.sponsorId.equals(props.recipientId)) {
      return Result.fail(new ValidationError('Sponsor and recipient must be different', 'recipientId'))
    }

    if (!props.currency || props.currency.trim().length === 0) {
      return Result.fail(new ValidationError('Currency is required', 'currency'))
    }

    const id = DisbursementId.generate()
    const auditInfo = createAuditInfo(props.sponsorId.value)

    const disbursement = new Disbursement(id, {
      sponsorId: props.sponsorId,
      recipientId: props.recipientId,
      sponsorshipId: props.sponsorshipId ?? null,
      amountKobo: props.amountKobo,
      currency: props.currency,
      purpose: props.purpose,
      purposeDescription: props.purposeDescription ?? null,
      recipientType: props.recipientType,
      status: DisbursementStatus.pending(),
      requiresApproval: props.requiresApproval ?? true,
      approvedAt: null,
      approvedBy: null,
      rejectionReason: null,
      paymentMethod: null,
      paymentReference: null,
      transactionId: null,
      bankAccountId: null,
      bankName: null,
      accountNumberLast4: null,
      scheduledFor: props.scheduledFor ?? null,
      processedAt: null,
      completedAt: null,
      failedAt: null,
      failureReason: null,
      supportingDocuments: null,
      notes: props.notes ?? null,
      auditInfo,
    })

    disbursement.addDomainEvent(
      new DisbursementCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Disbursement',
        version: 0,
        sponsorId: props.sponsorId.value,
        recipientId: props.recipientId.value,
        sponsorshipId: props.sponsorshipId?.value ?? null,
        amountKobo: props.amountKobo,
        currency: props.currency,
        purpose: props.purpose,
        recipientType: props.recipientType,
      })
    )

    return Result.ok(disbursement)
  }

  static reconstitute(props: ReconstitutedDisbursementProps): Disbursement {
    return new Disbursement(
      props.id,
      {
        sponsorId: props.sponsorId,
        recipientId: props.recipientId,
        sponsorshipId: props.sponsorshipId,
        amountKobo: props.amountKobo,
        currency: props.currency,
        purpose: props.purpose,
        purposeDescription: props.purposeDescription,
        recipientType: props.recipientType,
        status: props.status,
        requiresApproval: props.requiresApproval,
        approvedAt: props.approvedAt,
        approvedBy: props.approvedBy,
        rejectionReason: props.rejectionReason,
        paymentMethod: props.paymentMethod,
        paymentReference: props.paymentReference,
        transactionId: props.transactionId,
        bankAccountId: props.bankAccountId,
        bankName: props.bankName,
        accountNumberLast4: props.accountNumberLast4,
        scheduledFor: props.scheduledFor,
        processedAt: props.processedAt,
        completedAt: props.completedAt,
        failedAt: props.failedAt,
        failureReason: props.failureReason,
        supportingDocuments: props.supportingDocuments,
        notes: props.notes,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  approve(approvedBy: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Disbursement', 'Cannot modify terminal disbursement')
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.approved())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._approvedAt = new Date()
    this._approvedBy = approvedBy
    this._auditInfo = updateAuditInfo(this._auditInfo, approvedBy)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: approvedBy,
      })
    )

    this.addDomainEvent(
      new DisbursementApprovedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        approvedBy,
      })
    )

    return Result.ok(undefined)
  }

  reject(rejectedBy: string, reason: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Disbursement', 'Cannot modify terminal disbursement')
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.cancelled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._rejectionReason = reason
    this._auditInfo = updateAuditInfo(this._auditInfo, rejectedBy)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: rejectedBy,
      })
    )

    this.addDomainEvent(
      new DisbursementRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        rejectedBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  startProcessing(processedBy: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Disbursement', 'Cannot modify terminal disbursement')
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.processing())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._processedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, processedBy)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: processedBy,
      })
    )

    this.addDomainEvent(
      new DisbursementProcessingEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        processedBy,
        paymentMethod: this._paymentMethod ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  complete(completedAt: Date, transactionId?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this._status.isProcessing()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'completed',
          'Can only complete processing disbursements'
        )
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.completed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._completedAt = completedAt
    if (transactionId) {
      this._transactionId = transactionId
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DisbursementCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        completedAt: this._completedAt ?? new Date(),
        transactionId,
        paymentReference: this._paymentReference ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  fail(failedAt: Date, reason: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this._status.isProcessing()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'failed',
          'Can only fail processing disbursements'
        )
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.failed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._failedAt = failedAt
    this._failureReason = reason
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new DisbursementFailedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        failedAt: failedAt,
        reason: reason,
      })
    )

    return Result.ok(undefined)
  }

  cancel(cancelledBy: string, reason?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.canBeModified) {
      return Result.fail(
        new GenericDomainError('Disbursement', 'Cannot modify terminal disbursement')
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.cancelled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    if (reason) {
      this._rejectionReason = reason
    }
    this._auditInfo = updateAuditInfo(this._auditInfo, cancelledBy)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: cancelledBy,
      })
    )

    this.addDomainEvent(
      new DisbursementCancelledEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        cancelledBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  refund(refundedBy: string, reason?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this._status.isCompleted()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'refunded',
          'Can only refund completed disbursements'
        )
      )
    }

    const transitionResult = this._status.transitionTo(DisbursementStatus.refunded())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, refundedBy)

    this.addDomainEvent(
      new DisbursementStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: refundedBy,
      })
    )

    this.addDomainEvent(
      new DisbursementRefundedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Disbursement',
        version: this.version,
        sponsorId: this._sponsorId.value,
        recipientId: this._recipientId.value,
        refundedBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  updatePaymentDetails(
    paymentMethod?: string,
    paymentReference?: string,
    transactionId?: string
  ): Result<void, GenericDomainError> {
    if (!this._status.isProcessing() && !this._status.isCompleted()) {
      return Result.fail(
        new GenericDomainError(
          'Disbursement',
          'Payment details can only be updated when processing or completed'
        )
      )
    }

    if (paymentMethod !== undefined) {
      this._paymentMethod = paymentMethod
    }
    if (paymentReference !== undefined) {
      this._paymentReference = paymentReference
    }
    if (transactionId !== undefined) {
      this._transactionId = transactionId
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)

    return Result.ok(undefined)
  }

  updateBankDetails(
    bankAccountId?: string,
    bankName?: string,
    accountNumberLast4?: string
  ): void {
    if (bankAccountId !== undefined) {
      this._bankAccountId = bankAccountId
    }
    if (bankName !== undefined) {
      this._bankName = bankName
    }
    if (accountNumberLast4 !== undefined) {
      this._accountNumberLast4 = accountNumberLast4
    }
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  addNotes(notes: string, updatedBy: string): void {
    this._notes = this._notes ? `${this._notes}\n${notes}` : notes
    this._auditInfo = updateAuditInfo(this._auditInfo, updatedBy)
  }

  // Queries
  canBeApproved(): boolean {
    return this._status.isPending()
  }

  canBeProcessed(): boolean {
    return this._status.isApproved()
  }

  canBeCancelled(): boolean {
    return this._status.isPending() || this._status.isApproved()
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      sponsorId: this._sponsorId.value,
      recipientId: this._recipientId.value,
      sponsorshipId: this._sponsorshipId?.value ?? null,
      amountKobo: this._amountKobo,
      currency: this._currency,
      purpose: this._purpose,
      purposeDescription: this._purposeDescription,
      recipientType: this._recipientType,
      status: this._status.value,
      requiresApproval: this._requiresApproval,
      approvedAt: this._approvedAt?.toISOString() ?? null,
      approvedBy: this._approvedBy,
      rejectionReason: this._rejectionReason,
      paymentMethod: this._paymentMethod,
      paymentReference: this._paymentReference,
      transactionId: this._transactionId,
      bankAccountId: this._bankAccountId,
      bankName: this._bankName,
      accountNumberLast4: this._accountNumberLast4,
      scheduledFor: this._scheduledFor?.toISOString() ?? null,
      processedAt: this._processedAt?.toISOString() ?? null,
      completedAt: this._completedAt?.toISOString() ?? null,
      failedAt: this._failedAt?.toISOString() ?? null,
      failureReason: this._failureReason,
      supportingDocuments: this._supportingDocuments,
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
