/**
 * Enrollment Aggregate Root
 *
 * Manages the lifecycle of a student's enrollment at a university.
 * Created when an application is accepted and the student confirms enrollment.
 *
 * Invariants:
 * - Enrollment must be linked to an accepted application
 * - Status transitions must follow the state machine
 * - Funds verification must be for the correct term
 */

import { AggregateRoot, createAuditInfo, updateAuditInfo, type AuditInfo } from '@/domain/shared/entities/aggregate-root'
import { UserId } from '@/domain/shared/value-objects/user-id'
import { Result } from '@/domain/shared/types'
import { ValidationError, InvalidStateTransitionError, GenericDomainError } from '@/domain/shared/errors'
import { EnrollmentId } from '../value-objects/enrollment-id'
import { ApplicationId } from '../value-objects/application-id'
import { UniversityId } from '../value-objects/university-id'
import { ProgramId } from '../value-objects/program-id'
import { EnrollmentStatus } from '../value-objects/enrollment-status'
import { Intake } from '../value-objects/intake'
import {
  EnrollmentCreatedEvent,
  EnrollmentActivatedEvent,
  EnrollmentFundsVerifiedEvent,
  EnrollmentCompletedEvent,
  EnrollmentWithdrawnEvent,
  EnrollmentDeferredEvent,
  EnrollmentSuspendedEvent,
  EnrollmentStatusChangedEvent,
} from '../events/enrollment-events'

interface FundingVerification {
  verificationId: string
  termCovered: string
  verifiedAmountCents: number
  requiredAmountCents: number
  verifiedAt: Date
}

interface CreateEnrollmentProps {
  studentId: UserId
  universityId: UniversityId
  programId: ProgramId
  applicationId: ApplicationId
  intake: Intake
  expectedGraduationDate?: Date
}

interface ReconstituteEnrollmentProps {
  id: EnrollmentId
  studentId: UserId
  universityId: UniversityId
  programId: ProgramId
  applicationId: ApplicationId
  intake: Intake
  status: EnrollmentStatus
  expectedGraduationDate: Date | null
  fundingVerifications: FundingVerification[]
  activatedAt: Date | null
  completedAt: Date | null
  withdrawnAt: Date | null
  deferredTo: Intake | null
  suspensionReason: string | null
  auditInfo: AuditInfo
  version: number
}

export class Enrollment extends AggregateRoot<EnrollmentId> {
  private _studentId: UserId
  private _universityId: UniversityId
  private _programId: ProgramId
  private _applicationId: ApplicationId
  private _intake: Intake
  private _status: EnrollmentStatus
  private _expectedGraduationDate: Date | null
  private _fundingVerifications: FundingVerification[]
  private _activatedAt: Date | null
  private _completedAt: Date | null
  private _withdrawnAt: Date | null
  private _deferredTo: Intake | null
  private _suspensionReason: string | null
  private _auditInfo: AuditInfo

  protected get aggregateType(): string {
    return 'Enrollment'
  }

  private constructor(
    id: EnrollmentId,
    props: {
      studentId: UserId
      universityId: UniversityId
      programId: ProgramId
      applicationId: ApplicationId
      intake: Intake
      status: EnrollmentStatus
      expectedGraduationDate: Date | null
      fundingVerifications: FundingVerification[]
      activatedAt: Date | null
      completedAt: Date | null
      withdrawnAt: Date | null
      deferredTo: Intake | null
      suspensionReason: string | null
      auditInfo: AuditInfo
    },
    version: number = 0
  ) {
    super(id, version)
    this._studentId = props.studentId
    this._universityId = props.universityId
    this._programId = props.programId
    this._applicationId = props.applicationId
    this._intake = props.intake
    this._status = props.status
    this._expectedGraduationDate = props.expectedGraduationDate
    this._fundingVerifications = props.fundingVerifications
    this._activatedAt = props.activatedAt
    this._completedAt = props.completedAt
    this._withdrawnAt = props.withdrawnAt
    this._deferredTo = props.deferredTo
    this._suspensionReason = props.suspensionReason
    this._auditInfo = props.auditInfo
  }

  // Getters
  get studentId(): UserId { return this._studentId }
  get universityId(): UniversityId { return this._universityId }
  get programId(): ProgramId { return this._programId }
  get applicationId(): ApplicationId { return this._applicationId }
  get intake(): Intake { return this._intake }
  get status(): EnrollmentStatus { return this._status }
  get expectedGraduationDate(): Date | null { return this._expectedGraduationDate }
  get fundingVerifications(): readonly FundingVerification[] { return this._fundingVerifications }
  get activatedAt(): Date | null { return this._activatedAt }
  get completedAt(): Date | null { return this._completedAt }
  get withdrawnAt(): Date | null { return this._withdrawnAt }
  get deferredTo(): Intake | null { return this._deferredTo }
  get suspensionReason(): string | null { return this._suspensionReason }
  get auditInfo(): AuditInfo { return { ...this._auditInfo } }

  get isPending(): boolean {
    return this._status.isPending()
  }

  get isActive(): boolean {
    return this._status.isActiveEnrollment()
  }

  get isCompleted(): boolean {
    return this._status.isCompleted()
  }

  get isWithdrawn(): boolean {
    return this._status.isWithdrawn()
  }

  get isDeferred(): boolean {
    return this._status.isDeferred()
  }

  get isSuspended(): boolean {
    return this._status.isSuspended()
  }

  get latestFundingVerification(): FundingVerification | null {
    if (this._fundingVerifications.length === 0) return null
    return this._fundingVerifications[this._fundingVerifications.length - 1] ?? null
  }

  // Factory Methods
  static create(props: CreateEnrollmentProps): Result<Enrollment, ValidationError> {
    const id = EnrollmentId.generate()
    const auditInfo = createAuditInfo(props.studentId.value)

    const enrollment = new Enrollment(id, {
      studentId: props.studentId,
      universityId: props.universityId,
      programId: props.programId,
      applicationId: props.applicationId,
      intake: props.intake,
      status: EnrollmentStatus.pending(),
      expectedGraduationDate: props.expectedGraduationDate ?? null,
      fundingVerifications: [],
      activatedAt: null,
      completedAt: null,
      withdrawnAt: null,
      deferredTo: null,
      suspensionReason: null,
      auditInfo,
    })

    enrollment.addDomainEvent(
      new EnrollmentCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Enrollment',
        version: 0,
        studentId: props.studentId.value,
        universityId: props.universityId.value,
        programId: props.programId.value,
        applicationId: props.applicationId.value,
        intake: props.intake.toString(),
        expectedGraduationDate: props.expectedGraduationDate?.toISOString(),
      })
    )

    return Result.ok(enrollment)
  }

  static reconstitute(props: ReconstituteEnrollmentProps): Enrollment {
    return new Enrollment(
      props.id,
      {
        studentId: props.studentId,
        universityId: props.universityId,
        programId: props.programId,
        applicationId: props.applicationId,
        intake: props.intake,
        status: props.status,
        expectedGraduationDate: props.expectedGraduationDate,
        fundingVerifications: props.fundingVerifications,
        activatedAt: props.activatedAt,
        completedAt: props.completedAt,
        withdrawnAt: props.withdrawnAt,
        deferredTo: props.deferredTo,
        suspensionReason: props.suspensionReason,
        auditInfo: props.auditInfo,
      },
      props.version
    )
  }

  // Commands
  activate(): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(EnrollmentStatus.active())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._activatedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new EnrollmentActivatedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        activatedAt: this._activatedAt.toISOString(),
        enrollmentId: this._id.value,
      })
    )

    return Result.ok(undefined)
  }

  recordFundingVerification(
    verificationId: string,
    termCovered: string,
    verifiedAmountCents: number,
    requiredAmountCents: number
  ): void {
    const verification: FundingVerification = {
      verificationId,
      termCovered,
      verifiedAmountCents,
      requiredAmountCents,
      verifiedAt: new Date(),
    }

    this._fundingVerifications.push(verification)
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new EnrollmentFundsVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        verifiedAmountCents,
        requiredAmountCents,
        termCovered,
        verificationId,
      })
    )
  }

  complete(degreeAwarded?: string, finalGPA?: number): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(EnrollmentStatus.completed())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._completedAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    this.addDomainEvent(
      new EnrollmentCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        completedAt: this._completedAt.toISOString(),
        degreeAwarded,
        finalGPA,
      })
    )

    return Result.ok(undefined)
  }

  withdraw(
    reason?: string,
    initiatedBy: 'student' | 'university' = 'student'
  ): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(EnrollmentStatus.withdrawn())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._withdrawnAt = new Date()
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        reason,
      })
    )

    this.addDomainEvent(
      new EnrollmentWithdrawnEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        withdrawnAt: this._withdrawnAt.toISOString(),
        reason,
        initiatedBy,
      })
    )

    return Result.ok(undefined)
  }

  defer(deferredTo: Intake, reason?: string): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (deferredTo.isBefore(this._intake)) {
      return Result.fail(
        new GenericDomainError('Enrollment', 'Cannot defer to a past intake')
      )
    }

    const transitionResult = this._status.transitionTo(EnrollmentStatus.deferred())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._deferredTo = deferredTo
    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        reason,
      })
    )

    this.addDomainEvent(
      new EnrollmentDeferredEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        deferredTo: deferredTo.toString(),
        reason,
      })
    )

    return Result.ok(undefined)
  }

  suspend(reason: string, expectedResumeDate?: Date): Result<void, InvalidStateTransitionError> {
    const transitionResult = this._status.transitionTo(EnrollmentStatus.suspended())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._suspensionReason = reason
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
        reason,
      })
    )

    this.addDomainEvent(
      new EnrollmentSuspendedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        studentId: this._studentId.value,
        universityId: this._universityId.value,
        programId: this._programId.value,
        suspendedAt: new Date().toISOString(),
        reason,
        expectedResumeDate: expectedResumeDate?.toISOString(),
      })
    )

    return Result.ok(undefined)
  }

  reinstate(): Result<void, InvalidStateTransitionError> {
    // From suspended back to active
    const transitionResult = this._status.transitionTo(EnrollmentStatus.active())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value
    this._suspensionReason = null
    this._auditInfo = updateAuditInfo(this._auditInfo)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  resumeFromDeferred(): Result<void, InvalidStateTransitionError | GenericDomainError> {
    if (!this.isDeferred) {
      return Result.fail(
        new GenericDomainError('Enrollment', 'Enrollment is not deferred')
      )
    }

    // From deferred back to pending
    const transitionResult = this._status.transitionTo(EnrollmentStatus.pending())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(transitionResult.error)
    }

    const previousStatus = this._status.value
    this._status = transitionResult.value

    // Update intake to the deferred intake
    if (this._deferredTo) {
      this._intake = this._deferredTo
      this._deferredTo = null
    }

    this._auditInfo = updateAuditInfo(this._auditInfo, this._studentId.value)

    this.addDomainEvent(
      new EnrollmentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: 'Enrollment',
        version: this.version,
        previousStatus,
        newStatus: this._status.value,
      })
    )

    return Result.ok(undefined)
  }

  // Queries
  getTotalVerifiedFundsCents(): number {
    return this._fundingVerifications.reduce(
      (sum, v) => sum + v.verifiedAmountCents,
      0
    )
  }

  hasFundingVerificationForTerm(term: string): boolean {
    return this._fundingVerifications.some(v => v.termCovered === term)
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      studentId: this._studentId.value,
      universityId: this._universityId.value,
      programId: this._programId.value,
      applicationId: this._applicationId.value,
      intake: this._intake.toJSON(),
      status: this._status.toJSON(),
      expectedGraduationDate: this._expectedGraduationDate?.toISOString() ?? null,
      fundingVerifications: this._fundingVerifications.map(v => ({
        ...v,
        verifiedAt: v.verifiedAt.toISOString(),
      })),
      totalVerifiedFundsCents: this.getTotalVerifiedFundsCents(),
      activatedAt: this._activatedAt?.toISOString() ?? null,
      completedAt: this._completedAt?.toISOString() ?? null,
      withdrawnAt: this._withdrawnAt?.toISOString() ?? null,
      deferredTo: this._deferredTo?.toJSON() ?? null,
      suspensionReason: this._suspensionReason,
      isPending: this.isPending,
      isActive: this.isActive,
      isCompleted: this.isCompleted,
      isWithdrawn: this.isWithdrawn,
      isDeferred: this.isDeferred,
      isSuspended: this.isSuspended,
      auditInfo: {
        createdAt: this._auditInfo.createdAt.toISOString(),
        createdBy: this._auditInfo.createdBy,
        updatedAt: this._auditInfo.updatedAt.toISOString(),
        updatedBy: this._auditInfo.updatedBy,
      },
    }
  }
}
