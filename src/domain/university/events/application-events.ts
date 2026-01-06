/**
 * Application Domain Events
 *
 * Events published by the Application aggregate during its lifecycle.
 */

import { BaseDomainEvent, DomainEventProps } from '@/domain/shared/events/domain-event'

/**
 * Base interface for application event data (for documentation purposes).
 * Exported for use by event handlers and consumers.
 */
export interface ApplicationEventData {
  aggregateId: string
  aggregateType: 'Application'
  version: number
  studentId: string
  universityId: string
  programId: string
  intake: string
}

/**
 * Published when a new application is created (draft).
 */
export class ApplicationCreatedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly intake: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      intake: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.intake = props.intake
  }

  get eventType(): string {
    return 'application.created'
  }
}

/**
 * Published when an application is submitted for review.
 */
export class ApplicationSubmittedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly submittedAt: string
  readonly documentIds: string[]

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      submittedAt: string
      documentIds: string[]
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.submittedAt = props.submittedAt
    this.documentIds = props.documentIds
  }

  get eventType(): string {
    return 'application.submitted'
  }
}

/**
 * Published when an application moves to under_review.
 */
export class ApplicationReviewStartedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly reviewerId: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      reviewerId: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.reviewerId = props.reviewerId
  }

  get eventType(): string {
    return 'application.review_started'
  }
}

/**
 * Published when an application is accepted.
 */
export class ApplicationAcceptedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly intake: string
  readonly acceptedAt: string
  readonly acceptedBy: string
  readonly enrollmentDeadline?: string
  readonly conditions?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      intake: string
      acceptedAt: string
      acceptedBy: string
      enrollmentDeadline?: string
      conditions?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.intake = props.intake
    this.acceptedAt = props.acceptedAt
    this.acceptedBy = props.acceptedBy
    this.enrollmentDeadline = props.enrollmentDeadline
    this.conditions = props.conditions
  }

  get eventType(): string {
    return 'application.accepted'
  }
}

/**
 * Published when an application is rejected.
 */
export class ApplicationRejectedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly rejectedAt: string
  readonly rejectedBy: string
  readonly reason?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      rejectedAt: string
      rejectedBy: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.rejectedAt = props.rejectedAt
    this.rejectedBy = props.rejectedBy
    this.reason = props.reason
  }

  get eventType(): string {
    return 'application.rejected'
  }
}

/**
 * Published when a student withdraws their application.
 */
export class ApplicationWithdrawnEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly withdrawnAt: string
  readonly reason?: string
  readonly previousStatus: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      withdrawnAt: string
      reason?: string
      previousStatus: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.withdrawnAt = props.withdrawnAt
    this.reason = props.reason
    this.previousStatus = props.previousStatus
  }

  get eventType(): string {
    return 'application.withdrawn'
  }
}

/**
 * Published when a document is attached to an application.
 */
export class ApplicationDocumentAttachedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly documentId: string
  readonly documentType: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      documentId: string
      documentType: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.documentId = props.documentId
    this.documentType = props.documentType
  }

  get eventType(): string {
    return 'application.document_attached'
  }
}

/**
 * Published when funds are verified for an application.
 */
export class ApplicationFundsVerifiedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly verifiedAmountCents: number
  readonly requiredAmountCents: number
  readonly coveragePercent: number
  readonly verificationMethod: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      verifiedAmountCents: number
      requiredAmountCents: number
      coveragePercent: number
      verificationMethod: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.verifiedAmountCents = props.verifiedAmountCents
    this.requiredAmountCents = props.requiredAmountCents
    this.coveragePercent = props.coveragePercent
    this.verificationMethod = props.verificationMethod
  }

  get eventType(): string {
    return 'application.funds_verified'
  }
}

/**
 * Published when additional documents are requested from the applicant.
 */
export class ApplicationDocumentsRequestedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly requestedBy: string
  readonly requestedDocuments: string
  readonly requestedAt: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      requestedBy: string
      requestedDocuments: string
      requestedAt: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.requestedBy = props.requestedBy
    this.requestedDocuments = props.requestedDocuments
    this.requestedAt = props.requestedAt
  }

  get eventType(): string {
    return 'application.documents_requested'
  }
}

/**
 * Published when an application is placed on a waitlist.
 */
export class ApplicationWaitlistedEvent extends BaseDomainEvent {
  readonly studentId: string
  readonly universityId: string
  readonly programId: string
  readonly waitlistedBy: string
  readonly waitlistedAt: string
  readonly reason?: string

  constructor(
    props: DomainEventProps & {
      studentId: string
      universityId: string
      programId: string
      waitlistedBy: string
      waitlistedAt: string
      reason?: string
    }
  ) {
    super(props)
    this.studentId = props.studentId
    this.universityId = props.universityId
    this.programId = props.programId
    this.waitlistedBy = props.waitlistedBy
    this.waitlistedAt = props.waitlistedAt
    this.reason = props.reason
  }

  get eventType(): string {
    return 'application.waitlisted'
  }
}

/**
 * Published when application status changes.
 */
export class ApplicationStatusChangedEvent extends BaseDomainEvent {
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
    return 'application.status_changed'
  }
}
