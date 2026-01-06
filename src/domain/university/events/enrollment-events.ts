/**
 * Enrollment Domain Events
 *
 * Events published by the Enrollment aggregate during its lifecycle.
 */

import { BaseDomainEvent, DomainEventProps } from '@/domain/shared/events/domain-event'

/**
 * Published when a new enrollment is created.
 */
export class EnrollmentCreatedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly applicationId: string
  readonly intake: string
  readonly expectedGraduationDate?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      applicationId: string
      intake: string
      expectedGraduationDate?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.applicationId = props.applicationId
    this.intake = props.intake
    this.expectedGraduationDate = props.expectedGraduationDate
  }

  get eventType(): string {
    return 'enrollment.created'
  }
}

/**
 * Published when an enrollment is activated (student starts program).
 */
export class EnrollmentActivatedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly activatedAt: string
  readonly enrollmentId: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      activatedAt: string
      enrollmentId: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.activatedAt = props.activatedAt
    this.enrollmentId = props.enrollmentId
  }

  get eventType(): string {
    return 'enrollment.activated'
  }
}

/**
 * Published when enrollment funding is verified.
 */
export class EnrollmentFundsVerifiedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly verifiedAmountCents: number
  readonly requiredAmountCents: number
  readonly termCovered: string
  readonly verificationId: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      verifiedAmountCents: number
      requiredAmountCents: number
      termCovered: string
      verificationId: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.verifiedAmountCents = props.verifiedAmountCents
    this.requiredAmountCents = props.requiredAmountCents
    this.termCovered = props.termCovered
    this.verificationId = props.verificationId
  }

  get eventType(): string {
    return 'enrollment.funds_verified'
  }
}

/**
 * Published when an enrollment is completed (graduated).
 */
export class EnrollmentCompletedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly completedAt: string
  readonly degreeAwarded?: string
  readonly finalGPA?: number

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      completedAt: string
      degreeAwarded?: string
      finalGPA?: number
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.completedAt = props.completedAt
    this.degreeAwarded = props.degreeAwarded
    this.finalGPA = props.finalGPA
  }

  get eventType(): string {
    return 'enrollment.completed'
  }
}

/**
 * Published when an enrollment is withdrawn.
 */
export class EnrollmentWithdrawnEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly withdrawnAt: string
  readonly reason?: string
  readonly initiatedBy: 'student' | 'university'

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      withdrawnAt: string
      reason?: string
      initiatedBy: 'student' | 'university'
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.withdrawnAt = props.withdrawnAt
    this.reason = props.reason
    this.initiatedBy = props.initiatedBy
  }

  get eventType(): string {
    return 'enrollment.withdrawn'
  }
}

/**
 * Published when an enrollment is deferred.
 */
export class EnrollmentDeferredEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly deferredTo: string
  readonly reason?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      deferredTo: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.deferredTo = props.deferredTo
    this.reason = props.reason
  }

  get eventType(): string {
    return 'enrollment.deferred'
  }
}

/**
 * Published when an enrollment is suspended.
 */
export class EnrollmentSuspendedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly suspendedAt: string
  readonly reason: string
  readonly expectedResumeDate?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      suspendedAt: string
      reason: string
      expectedResumeDate?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.suspendedAt = props.suspendedAt
    this.reason = props.reason
    this.expectedResumeDate = props.expectedResumeDate
  }

  get eventType(): string {
    return 'enrollment.suspended'
  }
}

/**
 * Published when enrollment status changes.
 */
export class EnrollmentStatusChangedEvent extends BaseDomainEvent {
  readonly previousStatus: string
  readonly newStatus: string
  readonly changedBy?: string
  readonly reason?: string

  constructor(
    props: DomainEventProps & {
      previousStatus: string
      newStatus: string
      changedBy?: string
      reason?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
    this.reason = props.reason
  }

  get eventType(): string {
    return 'enrollment.status_changed'
  }
}
