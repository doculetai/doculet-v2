/**
 * Student Domain Events
 *
 * Events emitted by the Student aggregate to notify other contexts
 * of important changes in the student lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { StudentStatusType } from '../value-objects/student-status'

/**
 * Base props for student events
 */
interface StudentEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Fired when a new student is created
 */
export class StudentCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'student.created' as const
  readonly userId: string

  constructor(props: StudentEventProps & { userId: string }) {
    super(props)
    this.userId = props.userId
  }
}

/**
 * Fired when student completes their profile
 */
export class StudentProfileCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'student.profile_completed' as const
  readonly targetUniversity?: string
  readonly targetProgram?: string
  readonly intakeYear?: number

  constructor(
    props: StudentEventProps & {
      targetUniversity?: string
      targetProgram?: string
      intakeYear?: number
    }
  ) {
    super(props)
    this.targetUniversity = props.targetUniversity
    this.targetProgram = props.targetProgram
    this.intakeYear = props.intakeYear
  }
}

/**
 * Fired when student updates academic information
 */
export class StudentAcademicInfoUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'student.academic_info_updated' as const
  readonly updatedFields: string[]
  readonly previousValues?: Record<string, unknown>

  constructor(
    props: StudentEventProps & {
      updatedFields: string[]
      previousValues?: Record<string, unknown>
    }
  ) {
    super(props)
    this.updatedFields = props.updatedFields
    this.previousValues = props.previousValues
  }
}

/**
 * Fired when a document is added to the student
 */
export class StudentDocumentAddedEvent extends BaseDomainEvent {
  readonly eventType = 'student.document_added' as const
  readonly documentId: string
  readonly documentType?: string

  constructor(
    props: StudentEventProps & {
      documentId: string
      documentType?: string
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.documentType = props.documentType
  }
}

/**
 * Fired when a document is removed from the student
 */
export class StudentDocumentRemovedEvent extends BaseDomainEvent {
  readonly eventType = 'student.document_removed' as const
  readonly documentId: string
  readonly reason?: string

  constructor(
    props: StudentEventProps & {
      documentId: string
      reason?: string
    }
  ) {
    super(props)
    this.documentId = props.documentId
    this.reason = props.reason
  }
}

/**
 * Fired when a sponsor is added to the student
 */
export class StudentSponsorAddedEvent extends BaseDomainEvent {
  readonly eventType = 'student.sponsor_added' as const
  readonly sponsorshipId: string
  readonly sponsorUserId: string
  readonly relationship?: string

  constructor(
    props: StudentEventProps & {
      sponsorshipId: string
      sponsorUserId: string
      relationship?: string
    }
  ) {
    super(props)
    this.sponsorshipId = props.sponsorshipId
    this.sponsorUserId = props.sponsorUserId
    this.relationship = props.relationship
  }
}

/**
 * Fired when student submits for verification
 */
export class StudentVerificationSubmittedEvent extends BaseDomainEvent {
  readonly eventType = 'student.verification_submitted' as const
  readonly verificationStep: string
  readonly documentIds: string[]

  constructor(
    props: StudentEventProps & {
      verificationStep: string
      documentIds: string[]
    }
  ) {
    super(props)
    this.verificationStep = props.verificationStep
    this.documentIds = props.documentIds
  }
}

/**
 * Fired when student verification is completed
 */
export class StudentVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'student.verified' as const
  readonly verificationLevel: string
  readonly verifiedAt: Date

  constructor(
    props: StudentEventProps & {
      verificationLevel: string
      verifiedAt: Date
    }
  ) {
    super(props)
    this.verificationLevel = props.verificationLevel
    this.verifiedAt = props.verifiedAt
  }
}

/**
 * Fired when student is enrolled in a program
 */
export class StudentEnrolledEvent extends BaseDomainEvent {
  readonly eventType = 'student.enrolled' as const
  readonly enrollmentId: string
  readonly universityId: string
  readonly programId: string
  readonly startDate: Date

  constructor(
    props: StudentEventProps & {
      enrollmentId: string
      universityId: string
      programId: string
      startDate: Date
    }
  ) {
    super(props)
    this.enrollmentId = props.enrollmentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.startDate = props.startDate
  }
}

/**
 * Fired when student graduates
 */
export class StudentGraduatedEvent extends BaseDomainEvent {
  readonly eventType = 'student.graduated' as const
  readonly graduatedAt: Date
  readonly enrollmentId: string
  readonly programCompleted: string

  constructor(
    props: StudentEventProps & {
      graduatedAt: Date
      enrollmentId: string
      programCompleted: string
    }
  ) {
    super(props)
    this.graduatedAt = props.graduatedAt
    this.enrollmentId = props.enrollmentId
    this.programCompleted = props.programCompleted
  }
}

/**
 * Fired when student withdraws
 */
export class StudentWithdrawnEvent extends BaseDomainEvent {
  readonly eventType = 'student.withdrawn' as const
  readonly reason: string
  readonly withdrawnBy: string
  readonly effectiveDate: Date

  constructor(
    props: StudentEventProps & {
      reason: string
      withdrawnBy: string
      effectiveDate: Date
    }
  ) {
    super(props)
    this.reason = props.reason
    this.withdrawnBy = props.withdrawnBy
    this.effectiveDate = props.effectiveDate
  }
}

/**
 * Fired when student status changes
 */
export class StudentStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'student.status_changed' as const
  readonly previousStatus: StudentStatusType
  readonly newStatus: StudentStatusType
  readonly reason?: string
  readonly changedBy?: string

  constructor(
    props: StudentEventProps & {
      previousStatus: StudentStatusType
      newStatus: StudentStatusType
      reason?: string
      changedBy?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.reason = props.reason
    this.changedBy = props.changedBy
  }
}

/**
 * Fired when student verification step is completed
 */
export class StudentVerificationStepCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'student.verification_step_completed' as const
  readonly step: string
  readonly completedAt: Date
  readonly details?: Record<string, unknown>

  constructor(
    props: StudentEventProps & {
      step: string
      completedAt: Date
      details?: Record<string, unknown>
    }
  ) {
    super(props)
    this.step = props.step
    this.completedAt = props.completedAt
    this.details = props.details
  }
}
