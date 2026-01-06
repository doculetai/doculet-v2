/**
 * Application Aggregate Root
 *
 * Manages the lifecycle of a student's university application.
 *
 * Invariants:
 * - Application must have a valid student, university, and program
 * - Status transitions must follow the state machine
 * - Documents can only be attached while in draft
 * - Only draft applications can be edited
 * - Only accepted applications can be enrolled
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { ApplicationId } from '../value-objects/application-id'
import { UniversityId } from '../value-objects/university-id'
import { ProgramId } from '../value-objects/program-id'
import { ApplicationStatus } from '../value-objects/application-status'
import { Intake } from '../value-objects/intake'
import { FundingRequirement } from '../value-objects/funding-requirement'
import { ApplicationNote } from '../entities/application-note'
import {
  ApplicationCreatedEvent,
  ApplicationSubmittedEvent,
  ApplicationReviewStartedEvent,
  ApplicationAcceptedEvent,
  ApplicationRejectedEvent,
  ApplicationWithdrawnEvent,
  ApplicationDocumentAttachedEvent,
  ApplicationFundsVerifiedEvent,
  ApplicationStatusChangedEvent,
  ApplicationDocumentsRequestedEvent,
  ApplicationWaitlistedEvent,
} from '../events/application-events'

interface CreateApplicationProps {
  studentId: UserId
  universityId: UniversityId
  programId: ProgramId
  intake: Intake
  fundingRequirement?: FundingRequirement
}

interface ReconstituteApplicationProps {
  id: ApplicationId
  studentId: UserId
  universityId: UniversityId
  programId: ProgramId
  intake: Intake
  status: ApplicationStatus
  attachedDocumentIds: string[]
  verifiedFundsCents: number | null
  fundingRequirement: FundingRequirement | null
  notes: ApplicationNote[]
  submittedAt: Date | null
  reviewStartedAt: Date | null
  reviewedBy: string | null
  decidedAt: Date | null
  decisionReason: string | null
  enrollmentDeadline: Date | null
  conditions: string | null
  auditInfo: AuditInfo
  version: number
}

export class Application extends AggregateRoot<ApplicationId> {
  private _studentId: UserId
  private _universityId: UniversityId
  private _programId: ProgramId
  private _intake: Intake
  private _status: ApplicationStatus
  private _attachedDocumentIds: string[]
  private _verifiedFundsCents: number | null
  private _fundingRequirement: FundingRequirement | null
  private _notes: ApplicationNote[]
  private _submittedAt: Date | null
  private _reviewStartedAt: Date | null
  private _reviewedBy: string | null
  private _decidedAt: Date | null
  private _decisionReason: string | null
  private _enrollmentDeadline: Date | null
  private _conditions: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Application'
  }

  private constructor(
    id: ApplicationId,
    props: {
      studentId: UserId
      universityId: UniversityId
      programId: ProgramId
      intake: Intake
      status: ApplicationStatus
      attachedDocumentIds: string[]
      verifiedFundsCents: number | null
      fundingRequirement: FundingRequirement | null
      notes: ApplicationNote[]
      submittedAt: Date | null
      reviewStartedAt: Date | null
      reviewedBy: string | null
      decidedAt: Date | null
      decisionReason: string | null
      enrollmentDeadline: Date | null
      conditions: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._studentId = props.studentId
    this._universityId = props.universityId
    this._programId = props.programId
    this._intake = props.intake
    this._status = props.status
    this._attachedDocumentIds = props.attachedDocumentIds
    this._verifiedFundsCents = props.verifiedFundsCents
    this._fundingRequirement = props.fundingRequirement
    this._notes = props.notes
    this._submittedAt = props.submittedAt
    this._reviewStartedAt = props.reviewStartedAt
    this._reviewedBy = props.reviewedBy
    this._decidedAt = props.decidedAt
    this._decisionReason = props.decisionReason
    this._enrollmentDeadline = props.enrollmentDeadline
    this._conditions = props.conditions
    this._auditInfo = props.auditInfo
  }

  // Getters
  get studentId(): UserId { return this._studentId }
  get universityId(): UniversityId { return this._universityId }
  get programId(): ProgramId { return this._programId }
  get intake(): Intake { return this._intake }
  get status(): ApplicationStatus { return this._status }
  get attachedDocumentIds(): readonly string[] { return this._attachedDocumentIds }
  get verifiedFundsCents(): number | null { return this._verifiedFundsCents }
  get fundingRequirement(): FundingRequirement | null { return this._fundingRequirement }
  get notes(): readonly ApplicationNote[] { return this._notes }
  get submittedAt(): Date | null { return this._submittedAt }
  get reviewStartedAt(): Date | null { return this._reviewStartedAt }
  get reviewedBy(): string | null { return this._reviewedBy }
  get decidedAt(): Date | null { return this._decidedAt }
  get decisionReason(): string | null { return this._decisionReason }
  get enrollmentDeadline(): Date | null { return this._enrollmentDeadline }
  get conditions(): string | null { return this._conditions }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isDraft(): boolean {
    return this._status.isDraft()
  }

  get isSubmitted(): boolean {
    return this._status.isSubmitted()
  }

  get isUnderReview(): boolean {
    return this._status.isUnderReview()
  }

  get isAccepted(): boolean {
    return this._status.isAccepted()
  }

  get isRejected(): boolean {
    return this._status.isRejected()
  }

  get isEnrolled(): boolean {
    return this._status.isEnrolled()
  }

  get isWithdrawn(): boolean {
    return this._status.isWithdrawn()
  }

  get isPending(): boolean {
    return this._status.isPending()
  }

  get canEdit(): boolean {
    return this._status.canBeEdited()
  }

  get documentCount(): number {
    return this._attachedDocumentIds.length
  }

  get hasDocuments(): boolean {
    return this._attachedDocumentIds.length > 0
  }

  // Factory Methods
  static create(props: CreateApplicationProps): Result<Application, ValidationError> {
    const id = ApplicationId.generate()
    const auditInfo = createAuditInfo(props.studentId.value)

    const application = new Application(id, {
      studentId: props.studentId,
      universityId: props.universityId,
      programId: props.programId,
      intake: props.intake,
      status: ApplicationStatus.draft(),
      attachedDocumentIds: [],
      verifiedFundsCents: null,
      fundingRequirement: props.fundingRequirement ?? null,
      notes: [],
      submittedAt: null,
      reviewStartedAt: null,
      reviewedBy: null,
      decidedAt: null,
      decisionReason: null,
      enrollmentDeadline: null,
      conditions: null,
      auditInfo,
    })

    application.addDomainEvent(
      new ApplicationCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Application',
        version: 0,
        studentId: props.studentId.value,
        universityId: props.universityId.value,
        programId: props.programId.value,
        intake: props.intake.toString(),
      })
    )

    return Result.ok(application)
  }

  static reconstitute(props: ReconstituteApplicationProps): Application {
    return new Application(
      props.id,
      {
        studentId: props.studentId,
        universityId: props.universityId,
        programId: props.programId,
        intake: props.intake,
        status: props.status,
        attachedDocumentIds: props.attachedDocumentIds,
        verifiedFundsCents: props.verifiedFundsCents,
        fundingRequirement: props.fundingRequirement,
        notes: props.notes,
        submittedAt: props.submittedAt,
        reviewStartedAt: props.reviewStartedAt,
        reviewedBy: props.reviewedBy,
        decidedAt: props.decidedAt,
        decisionReason: props.decisionReason,
        enrollmentDeadline: props.enrollmentDeadline,
        conditions: props.conditions,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  attachDocument(documentId: string, documentType: string): Result<void, GenericDomainError> {
    if (!this.canEdit) {
      return Result.fail(
        new GenericDomainError('Application', 'Can only attach documents to draft applications')
      )
    }

    if (this._attachedDocumentIds.includes(documentId)) {
      return Result.fail(
        new GenericDomainError('Application', 'Document already attached')
      )
    }

    this._attachedDocumentIds.push(documentId)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new ApplicationDocumentAttachedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        documentId,
        documentType,
      })
    )

    return Result.ok(undefined)
  }

  removeDocument(documentId: string): Result<void, GenericDomainError> {
    if (!this.canEdit) {
      return Result.fail(
        new GenericDomainError('Application', 'Can only remove documents from draft applications')
      )
    }

    const index = this._attachedDocumentIds.indexOf(documentId)
    if (index === -1) {
      return Result.fail(
        new GenericDomainError('Application', 'Document not found in application')
      )
    }

    this._attachedDocumentIds.splice(index, 1)
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    return Result.ok(undefined)
  }

  submit(): Result<void, InvalidStateTransitionError | GenericDomainError> {
    // Validate documents attached
    if (!this.hasDocuments) {
      return Result.fail(
        new GenericDomainError('Application', 'Cannot submit application without documents')
      )
    }

    const transitionResult = this._status.transitionTo(ApplicationStatus.submitted())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._submittedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new ApplicationSubmittedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        submittedAt: this._submittedAt.toISOString(),
        documentIds: [...this._attachedDocumentIds],
      })
    )

    return Result.ok(undefined)
  }

  startReview(reviewerId: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(ApplicationStatus.underReview())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._reviewStartedAt = new Date()
    this._reviewedBy = reviewerId
    this._auditInfo = updateAuditInfo(this._auditInfo, reviewerId)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: reviewerId,
      })
    )

    this.addDomainEvent(
      new ApplicationReviewStartedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        reviewerId,
      })
    )

    return Result.ok(undefined)
  }

  accept(
    acceptedBy: string,
    options?: {
      enrollmentDeadline?: Date
      conditions?: string
    }
  ): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(ApplicationStatus.accepted())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._decidedAt = new Date()
    this._enrollmentDeadline = options?.enrollmentDeadline ?? null
    this._conditions = options?.conditions ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, acceptedBy)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: acceptedBy,
      })
    )

    this.addDomainEvent(
      new ApplicationAcceptedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        intake: this._intake.toString(),
        acceptedAt: this._decidedAt.toISOString(),
        acceptedBy,
        enrollmentDeadline: this._enrollmentDeadline?.toISOString(),
        conditions: this._conditions ?? undefined,
      })
    )

    return Result.ok(undefined)
  }

  reject(rejectedBy: string, reason?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(ApplicationStatus.rejected())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._decidedAt = new Date()
    this._decisionReason = reason ?? null
    this._auditInfo = updateAuditInfo(this._auditInfo, rejectedBy)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: rejectedBy,
        reason,
      })
    )

    this.addDomainEvent(
      new ApplicationRejectedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        rejectedAt: this._decidedAt.toISOString(),
        rejectedBy,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  withdraw(reason?: string): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(ApplicationStatus.withdrawn())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        reason,
      })
    )

    this.addDomainEvent(
      new ApplicationWithdrawnEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        withdrawnAt: new Date().toISOString(),
        reason,
        previousStatus,
      })
    )

    return Result.ok(undefined)
  }

  markEnrolled(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(ApplicationStatus.enrolled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  recordFundsVerified(
    verifiedAmountCents: number,
    verificationMethod: string
  ): Result<void, GenericDomainError> {
    if (!this._fundingRequirement) {
      return Result.fail(
        new GenericDomainError('Application', 'No funding requirement set for this application')
      )
    }

    this._verifiedFundsCents = verifiedAmountCents
    this._auditInfo = updateAuditInfo(this._auditInfo)

    const coveragePercent = this._fundingRequirement.calculateCoveragePercent(
      verifiedAmountCents,
      'first_year'
    )

    this.addDomainEvent(
      new ApplicationFundsVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        verifiedAmountCents,
        requiredAmountCents: this._fundingRequirement.firstYearRequirementCents,
        coveragePercent,
        verificationMethod,
      })
    )

    return Result.ok(undefined)
  }

  addNote(note: ApplicationNote): void {
    this._notes.push(note)
    this._auditInfo = updateAuditInfo(this._auditInfo)
  }

  /**
   * Request additional documents from the applicant.
   * Can only be called when application is under_review.
   * Transitions status to 'documents_requested'.
   */
  requestDocuments(
    reviewerId: string,
    requestedDocuments: string
  ): Result<void, InvalidStateTransitionError | ValidationError> {
    // Validate the application is under review
    if (!this._status.isUnderReview()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'documents_requested',
          'Can only request documents when application is under review'
        )
      )
    }

    // Validate requested documents description is provided
    if (!requestedDocuments.trim()) {
      return Result.fail(
        new ValidationError('Application', 'Requested documents description is required')
      )
    }

    const previousStatus = this._status.value
    const targetStatus = ApplicationStatus.documentsRequested()
    const transitionResult = this._status.transitionTo(targetStatus)

    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    // Emit events
    this.addDomainEvent(
      new ApplicationDocumentsRequestedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        requestedBy: reviewerId,
        requestedDocuments,
        requestedAt: new Date().toISOString(),
      })
    )

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: reviewerId,
        reason: `Additional documents requested: ${requestedDocuments}`,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Put the application on a waitlist.
   * Can only be called when application is under_review.
   * Transitions status to 'waitlisted'.
   */
  waitlist(
    reviewerId: string,
    reason?: string
  ): Result<void, InvalidStateTransitionError> {
    // Validate the application is under review
    if (!this._status.isUnderReview()) {
      return Result.fail(
        new InvalidStateTransitionError(
          this._status.value,
          'waitlisted',
          'Can only waitlist applications that are under review'
        )
      )
    }

    const previousStatus = this._status.value
    const targetStatus = ApplicationStatus.waitlisted()
    const transitionResult = this._status.transitionTo(targetStatus)

    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    this._status = transitionResult.value
    this._auditInfo = updateAuditInfo(this._auditInfo)

    // Emit events
    this.addDomainEvent(
      new ApplicationWaitlistedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        waitlistedBy: reviewerId,
        waitlistedAt: new Date().toISOString(),
        reason,
      })
    )

    this.addDomainEvent(
      new ApplicationStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Application',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        changedBy: reviewerId,
        reason: reason ?? 'Application placed on waitlist',
      })
    )

    return Result.ok(undefined)
  }

  // Queries
  getFundingCoveragePercent(): number | null {
    if (!this._fundingRequirement || this._verifiedFundsCents === null) {
      return null
    }
    return this._fundingRequirement.calculateCoveragePercent(
      this._verifiedFundsCents,
      'first_year'
    )
  }

  getFundingGapCents(): number | null {
    if (!this._fundingRequirement || this._verifiedFundsCents === null) {
      return null
    }
    return this._fundingRequirement.calculateGapCents(
      this._verifiedFundsCents,
      'first_year'
    )
  }

  getExternalNotes(): ApplicationNote[] {
    return this._notes.filter(n => n.isExternal)
  }

  getInternalNotes(): ApplicationNote[] {
    return this._notes.filter(n => n.isInternal)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      studentId: this._studentId.value,
      universityId: this._universityId.value,
      programId: this._programId.value,
      intake: this._intake.toJSON(),
      status: this._status.toJSON(),
      attachedDocumentIds: this._attachedDocumentIds,
      verifiedFundsCents: this._verifiedFundsCents,
      fundingRequirement: this._fundingRequirement?.toJSON() ?? null,
      fundingCoveragePercent: this.getFundingCoveragePercent(),
      fundingGapCents: this.getFundingGapCents(),
      noteCount: this._notes.length,
      submittedAt: this._submittedAt?.toISOString() ?? null,
      reviewStartedAt: this._reviewStartedAt?.toISOString() ?? null,
      reviewedBy: this._reviewedBy,
      decidedAt: this._decidedAt?.toISOString() ?? null,
      decisionReason: this._decisionReason,
      enrollmentDeadline: this._enrollmentDeadline?.toISOString() ?? null,
      conditions: this._conditions,
      isDraft: this.isDraft,
      isSubmitted: this.isSubmitted,
      isAccepted: this.isAccepted,
      isRejected: this.isRejected,
      isPending: this.isPending,
      canEdit: this.canEdit,
      documentCount: this.documentCount,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
