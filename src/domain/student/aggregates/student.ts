/**
 * Student Aggregate Root
 *
 * Central aggregate for student management in the education platform.
 * Coordinates student profile, verification, documents, sponsorships, and enrollment.
 *
 * Note: StudentId = UserId (a student is a user with student role)
 */

import { AggregateRoot } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError, GenericDomainError, ErrorCodes } from '@/domain/shared/errors'
import { UserId } from '@/domain/shared/value-objects'
import { StudentId, StudentStatus, AcademicLevel, StudyMode } from '../value-objects'
import type { StudentStatusType } from '../value-objects/student-status'
import type { AcademicLevelType } from '../value-objects/academic-level'
import type { StudyModeType } from '../value-objects/study-mode'
import {
  StudentCreatedEvent,
  StudentProfileCompletedEvent,
  StudentAcademicInfoUpdatedEvent,
  StudentDocumentAddedEvent,
  StudentDocumentRemovedEvent,
  StudentSponsorAddedEvent,
  StudentVerificationSubmittedEvent,
  StudentVerificationStepCompletedEvent,
  StudentVerifiedEvent,
  StudentEnrolledEvent,
  StudentGraduatedEvent,
  StudentWithdrawnEvent,
  StudentStatusChangedEvent,
} from '../events'

/**
 * Financial profile for student funding requirements
 */
export interface FinancialProfile {
  estimatedTuition?: number
  estimatedLiving?: number
  estimatedTotal?: number
  currency: string
  confirmedFunding?: number
  fundingGap?: number
  fundingSources?: {
    personal?: number
    family?: number
    scholarship?: number
    loan?: number
    sponsor?: number
  }
}

/**
 * Verification progress tracking
 */
export interface VerificationProgress {
  identityVerified: boolean
  identityVerifiedAt?: Date
  documentsVerified: boolean
  documentsVerifiedAt?: Date
  academicVerified: boolean
  academicVerifiedAt?: Date
  financialVerified: boolean
  financialVerifiedAt?: Date
  completedSteps: string[]
  currentStep?: string
}

/**
 * Application history entry
 */
export interface ApplicationHistoryEntry {
  applicationId: string
  universityId: string
  programId: string
  status: string
  appliedAt: Date
  decidedAt?: Date
  decision?: 'accepted' | 'rejected' | 'waitlisted' | 'withdrawn'
}

/**
 * Student state for persistence
 */
export interface StudentState {
  id: string
  version: number
  createdAt: Date
  updatedAt: Date
  status: StudentStatusType
  targetUniversity?: string
  targetProgram?: string
  intakeYear?: number
  academicLevel?: AcademicLevelType
  studyMode?: StudyModeType
  financialProfile: FinancialProfile
  verificationProgress: VerificationProgress
  applicationHistory: ApplicationHistoryEntry[]
  documentIds: string[]
  sponsorshipIds: string[]
  currentEnrollmentId?: string
  graduatedAt?: Date
  notes?: string
}

/**
 * Props for creating a new Student
 */
interface CreateStudentProps {
  userId: UserId
  targetUniversity?: string
  targetProgram?: string
  intakeYear?: number
  academicLevel?: AcademicLevel
  studyMode?: StudyMode
}

/**
 * Student Aggregate Root
 */
export class Student extends AggregateRoot<StudentId> {
  private _status: StudentStatus
  private _targetUniversity?: string
  private _targetProgram?: string
  private _intakeYear?: number
  private _academicLevel?: AcademicLevel
  private _studyMode?: StudyMode
  private _financialProfile: FinancialProfile
  private _verificationProgress: VerificationProgress
  private _applicationHistory: ApplicationHistoryEntry[]
  private _documentIds: string[]
  private _sponsorshipIds: string[]
  private _currentEnrollmentId?: string
  private _graduatedAt?: Date
  private _notes?: string
  private _createdAt: Date
  private _updatedAt: Date

  private constructor(
    id: StudentId,
    status: StudentStatus,
    financialProfile: FinancialProfile,
    verificationProgress: VerificationProgress,
    version: number,
    createdAt: Date,
    updatedAt: Date
  ) {
    super(id, version)
    this._status = status
    this._financialProfile = financialProfile
    this._verificationProgress = verificationProgress
    this._applicationHistory = []
    this._documentIds = []
    this._sponsorshipIds = []
    this._createdAt = createdAt
    this._updatedAt = updatedAt
  }

  // ============ Aggregate Type ============

  protected get aggregateType(): string {
    return 'Student'
  }

  // ============ Getters ============

  get status(): StudentStatus {
    return this._status
  }

  get targetUniversity(): string | undefined {
    return this._targetUniversity
  }

  get targetProgram(): string | undefined {
    return this._targetProgram
  }

  get intakeYear(): number | undefined {
    return this._intakeYear
  }

  get academicLevel(): AcademicLevel | undefined {
    return this._academicLevel
  }

  get studyMode(): StudyMode | undefined {
    return this._studyMode
  }

  get financialProfile(): FinancialProfile {
    return { ...this._financialProfile }
  }

  get verificationProgress(): VerificationProgress {
    return { ...this._verificationProgress }
  }

  get applicationHistory(): readonly ApplicationHistoryEntry[] {
    return [...this._applicationHistory]
  }

  get documentIds(): readonly string[] {
    return [...this._documentIds]
  }

  get sponsorshipIds(): readonly string[] {
    return [...this._sponsorshipIds]
  }

  get currentEnrollmentId(): string | undefined {
    return this._currentEnrollmentId
  }

  get graduatedAt(): Date | undefined {
    return this._graduatedAt
  }

  get notes(): string | undefined {
    return this._notes
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  /**
   * Check if student profile is complete enough for verification
   */
  get isProfileComplete(): boolean {
    return !!(
      this._targetUniversity &&
      this._targetProgram &&
      this._intakeYear &&
      this._academicLevel &&
      this._studyMode
    )
  }

  /**
   * Check if student is fully verified
   */
  get isFullyVerified(): boolean {
    return (
      this._verificationProgress.identityVerified &&
      this._verificationProgress.documentsVerified
    )
  }

  /**
   * Check if student can apply to programs
   */
  get canApply(): boolean {
    return this._status.canApply
  }

  /**
   * Check if student can receive funding
   */
  get canReceiveFunding(): boolean {
    return this._status.canReceiveFunding
  }

  // ============ Factory Methods ============

  /**
   * Create a new student (from user registration)
   */
  static create(props: CreateStudentProps): Result<Student, ValidationError> {
    // StudentId = UserId (same identity)
    const id = StudentId.fromTrusted(props.userId.value)
    const now = new Date()

    const defaultFinancialProfile: FinancialProfile = {
      currency: 'USD',
    }

    const defaultVerificationProgress: VerificationProgress = {
      identityVerified: false,
      documentsVerified: false,
      academicVerified: false,
      financialVerified: false,
      completedSteps: [],
    }

    const student = new Student(
      id,
      StudentStatus.pending(),
      defaultFinancialProfile,
      defaultVerificationProgress,
      1,
      now,
      now
    )

    // Set optional props
    student._targetUniversity = props.targetUniversity
    student._targetProgram = props.targetProgram
    student._intakeYear = props.intakeYear
    student._academicLevel = props.academicLevel
    student._studyMode = props.studyMode

    // Raise creation event
    student.addDomainEvent(
      new StudentCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'Student',
        version: student.version,
        userId: props.userId.value,
      })
    )

    return Result.ok(student)
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(state: StudentState): Result<Student, ValidationError> {
    const idResult = StudentId.create(state.id)
    if (!Result.isOk(idResult)) {
      return Result.fail(idResult.error)
    }

    const statusResult = StudentStatus.create(state.status)
    if (!Result.isOk(statusResult)) {
      return Result.fail(statusResult.error)
    }

    const student = new Student(
      idResult.value,
      statusResult.value,
      state.financialProfile,
      state.verificationProgress,
      state.version,
      state.createdAt,
      state.updatedAt
    )

    // Restore all fields
    student._targetUniversity = state.targetUniversity
    student._targetProgram = state.targetProgram
    student._intakeYear = state.intakeYear
    student._currentEnrollmentId = state.currentEnrollmentId
    student._graduatedAt = state.graduatedAt
    student._notes = state.notes
    student._applicationHistory = state.applicationHistory || []
    student._documentIds = state.documentIds || []
    student._sponsorshipIds = state.sponsorshipIds || []

    // Restore value objects
    if (state.academicLevel) {
      const levelResult = AcademicLevel.create(state.academicLevel)
      if (Result.isOk(levelResult)) {
        student._academicLevel = levelResult.value
      }
    }

    if (state.studyMode) {
      const modeResult = StudyMode.create(state.studyMode)
      if (Result.isOk(modeResult)) {
        student._studyMode = modeResult.value
      }
    }

    return Result.ok(student)
  }

  // ============ Commands ============

  /**
   * Complete student profile
   */
  completeProfile(props: {
    targetUniversity: string
    targetProgram: string
    intakeYear: number
    academicLevel: AcademicLevel
    studyMode: StudyMode
  }): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot update profile in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    this._targetUniversity = props.targetUniversity
    this._targetProgram = props.targetProgram
    this._intakeYear = props.intakeYear
    this._academicLevel = props.academicLevel
    this._studyMode = props.studyMode

    // Transition from pending to profile_incomplete
    if (this._status.isPending()) {
      this._status = StudentStatus.profileIncomplete()
    }

    this.touch()
    this.addDomainEvent(
      new StudentProfileCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        targetUniversity: props.targetUniversity,
        targetProgram: props.targetProgram,
        intakeYear: props.intakeYear,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update academic information
   */
  updateAcademicInfo(props: {
    targetUniversity?: string
    targetProgram?: string
    intakeYear?: number
    academicLevel?: AcademicLevel
    studyMode?: StudyMode
  }): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot update academic info in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    const previousValues: Record<string, unknown> = {}
    const updatedFields: string[] = []

    if (props.targetUniversity !== undefined) {
      previousValues.targetUniversity = this._targetUniversity
      this._targetUniversity = props.targetUniversity
      updatedFields.push('targetUniversity')
    }

    if (props.targetProgram !== undefined) {
      previousValues.targetProgram = this._targetProgram
      this._targetProgram = props.targetProgram
      updatedFields.push('targetProgram')
    }

    if (props.intakeYear !== undefined) {
      previousValues.intakeYear = this._intakeYear
      this._intakeYear = props.intakeYear
      updatedFields.push('intakeYear')
    }

    if (props.academicLevel !== undefined) {
      previousValues.academicLevel = this._academicLevel?.value
      this._academicLevel = props.academicLevel
      updatedFields.push('academicLevel')
    }

    if (props.studyMode !== undefined) {
      previousValues.studyMode = this._studyMode?.value
      this._studyMode = props.studyMode
      updatedFields.push('studyMode')
    }

    if (updatedFields.length > 0) {
      this.touch()
      this.addDomainEvent(
        new StudentAcademicInfoUpdatedEvent({
          aggregateId: this._id.value,
          aggregateType: this.aggregateType,
          version: this.version,
          updatedFields,
          previousValues,
        })
      )
    }

    return Result.ok(undefined)
  }

  /**
   * Add a document to the student
   */
  addDocument(documentId: string, documentType?: string): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot add documents in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    if (this._documentIds.includes(documentId)) {
      return Result.fail(
        new GenericDomainError('Student', 'Document already added', ErrorCodes.CONFLICT)
      )
    }

    this._documentIds.push(documentId)

    this.touch()
    this.addDomainEvent(
      new StudentDocumentAddedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        documentId,
        documentType,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Remove a document from the student
   */
  removeDocument(documentId: string, reason?: string): Result<void, GenericDomainError> {
    const index = this._documentIds.indexOf(documentId)
    if (index === -1) {
      return Result.fail(
        new GenericDomainError('Student', 'Document not found', ErrorCodes.NOT_FOUND)
      )
    }

    this._documentIds.splice(index, 1)

    this.touch()
    this.addDomainEvent(
      new StudentDocumentRemovedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        documentId,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Add a sponsor to the student
   */
  addSponsor(
    sponsorshipId: string,
    sponsorUserId: string,
    relationship?: string
  ): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot add sponsors in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    if (this._sponsorshipIds.includes(sponsorshipId)) {
      return Result.fail(
        new GenericDomainError('Student', 'Sponsorship already added', ErrorCodes.CONFLICT)
      )
    }

    this._sponsorshipIds.push(sponsorshipId)

    this.touch()
    this.addDomainEvent(
      new StudentSponsorAddedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        sponsorshipId,
        sponsorUserId,
        relationship,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Submit for verification
   */
  submitForVerification(
    verificationStep: string,
    documentIds: string[]
  ): Result<void, GenericDomainError> {
    if (!this.isProfileComplete) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Profile must be complete before verification',
          ErrorCodes.VALIDATION_ERROR
        )
      )
    }

    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot submit for verification in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    // Transition to documents_pending if in profile_incomplete
    if (this._status.isProfileIncomplete()) {
      this._status = StudentStatus.documentsPending()
    }

    this._verificationProgress = {
      ...this._verificationProgress,
      currentStep: verificationStep,
    }

    this.touch()
    this.addDomainEvent(
      new StudentVerificationSubmittedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        verificationStep,
        documentIds,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Complete a verification step
   */
  completeVerificationStep(
    step: string,
    details?: Record<string, unknown>
  ): Result<void, GenericDomainError> {
    const now = new Date()

    switch (step) {
      case 'identity':
        this._verificationProgress.identityVerified = true
        this._verificationProgress.identityVerifiedAt = now
        break
      case 'documents':
        this._verificationProgress.documentsVerified = true
        this._verificationProgress.documentsVerifiedAt = now
        break
      case 'academic':
        this._verificationProgress.academicVerified = true
        this._verificationProgress.academicVerifiedAt = now
        break
      case 'financial':
        this._verificationProgress.financialVerified = true
        this._verificationProgress.financialVerifiedAt = now
        break
      default:
        return Result.fail(
          new GenericDomainError(
            'Student',
            `Unknown verification step: ${step}`,
            ErrorCodes.VALIDATION_ERROR
          )
        )
    }

    if (!this._verificationProgress.completedSteps.includes(step)) {
      this._verificationProgress.completedSteps.push(step)
    }

    this.touch()
    this.addDomainEvent(
      new StudentVerificationStepCompletedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        step,
        completedAt: now,
        details,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark student as fully verified
   */
  markVerified(): Result<void, GenericDomainError> {
    if (!this.isFullyVerified) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'All verification steps must be completed',
          ErrorCodes.VALIDATION_ERROR
        )
      )
    }

    const transitionResult = this._status.transitionTo(StudentStatus.verified())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot mark as verified: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value

    this.touch()
    this.addDomainEvent(
      new StudentVerifiedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        verificationLevel: 'full',
        verifiedAt: new Date(),
      })
    )

    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason: 'Verification completed',
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Create an application (record in history)
   */
  createApplication(props: {
    applicationId: string
    universityId: string
    programId: string
  }): Result<void, GenericDomainError> {
    if (!this._status.canApply) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Student cannot apply in current status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    const entry: ApplicationHistoryEntry = {
      applicationId: props.applicationId,
      universityId: props.universityId,
      programId: props.programId,
      status: 'submitted',
      appliedAt: new Date(),
    }

    this._applicationHistory.push(entry)
    this.touch()

    return Result.ok(undefined)
  }

  /**
   * Enroll student in a program
   */
  enroll(props: {
    enrollmentId: string
    universityId: string
    programId: string
    startDate: Date
  }): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(StudentStatus.enrolled())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot enroll: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value
    this._currentEnrollmentId = props.enrollmentId

    this.touch()
    this.addDomainEvent(
      new StudentEnrolledEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        enrollmentId: props.enrollmentId,
        universityId: props.universityId,
        programId: props.programId,
        startDate: props.startDate,
      })
    )

    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason: 'Enrolled in program',
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Activate student (start active study)
   */
  activate(): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(StudentStatus.active())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot activate: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value

    this.touch()
    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason: 'Student activated',
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Graduate student
   */
  graduate(programCompleted: string): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(StudentStatus.graduated())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot graduate: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value
    this._graduatedAt = new Date()

    this.touch()
    this.addDomainEvent(
      new StudentGraduatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        graduatedAt: this._graduatedAt,
        enrollmentId: this._currentEnrollmentId || '',
        programCompleted,
      })
    )

    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason: 'Successfully graduated',
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Withdraw student
   */
  withdraw(reason: string, withdrawnBy: string): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(StudentStatus.withdrawn())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot withdraw: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value

    this.touch()
    this.addDomainEvent(
      new StudentWithdrawnEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        reason,
        withdrawnBy,
        effectiveDate: new Date(),
      })
    )

    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason,
        changedBy: withdrawnBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Suspend student
   */
  suspend(reason: string, suspendedBy: string): Result<void, GenericDomainError> {
    const transitionResult = this._status.transitionTo(StudentStatus.suspended())
    if (!Result.isOk(transitionResult)) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          `Cannot suspend: ${transitionResult.error.message}`,
          ErrorCodes.INVALID_STATE_TRANSITION
        )
      )
    }

    const previousStatus = this._status
    this._status = transitionResult.value

    this.touch()
    this.addDomainEvent(
      new StudentStatusChangedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        previousStatus: previousStatus.value,
        newStatus: this._status.value,
        reason,
        changedBy: suspendedBy,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Update financial profile
   */
  updateFinancialProfile(
    updates: Partial<FinancialProfile>
  ): Result<void, GenericDomainError> {
    if (this._status.isTerminal) {
      return Result.fail(
        new GenericDomainError(
          'Student',
          'Cannot update financial profile in terminal status',
          ErrorCodes.FORBIDDEN
        )
      )
    }

    this._financialProfile = {
      ...this._financialProfile,
      ...updates,
    }

    // Recalculate funding gap if we have enough data
    if (this._financialProfile.estimatedTotal !== undefined) {
      const confirmedFunding = this._financialProfile.confirmedFunding || 0
      this._financialProfile.fundingGap = Math.max(
        0,
        this._financialProfile.estimatedTotal - confirmedFunding
      )
    }

    this.touch()

    return Result.ok(undefined)
  }

  /**
   * Add notes to student record
   */
  addNote(note: string): Result<void, GenericDomainError> {
    const timestamp = new Date().toISOString()
    const formattedNote = `[${timestamp}] ${note}`

    this._notes = this._notes
      ? `${this._notes}\n${formattedNote}`
      : formattedNote

    this.touch()

    return Result.ok(undefined)
  }

  // ============ Private Methods ============

  private touch(): void {
    this._updatedAt = new Date()
  }

  // ============ Serialization ============

  toState(): StudentState {
    return {
      id: this._id.value,
      version: this.version,
      createdAt: this._createdAt,
      updatedAt: this._updatedAt,
      status: this._status.value,
      targetUniversity: this._targetUniversity,
      targetProgram: this._targetProgram,
      intakeYear: this._intakeYear,
      academicLevel: this._academicLevel?.value,
      studyMode: this._studyMode?.value,
      financialProfile: this._financialProfile,
      verificationProgress: this._verificationProgress,
      applicationHistory: this._applicationHistory,
      documentIds: this._documentIds,
      sponsorshipIds: this._sponsorshipIds,
      currentEnrollmentId: this._currentEnrollmentId,
      graduatedAt: this._graduatedAt,
      notes: this._notes,
    }
  }
}
