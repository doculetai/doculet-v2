/**
 * Program Domain Events
 *
 * Events published when programs are created, updated, or deactivated.
 */

import { BaseDomainEvent, DomainEventProps } from '@/domain/shared/events/domain-event'

/**
 * Published when a new program is created.
 */
export class ProgramCreatedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programName: string
  readonly programCode: string
  readonly programType: string
  readonly department: string

  constructor(
    props: DomainEventProps & {
      universityId: string
      programName: string
      programCode: string
      programType: string
      department: string
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programName = props.programName
    this.programCode = props.programCode
    this.programType = props.programType
    this.department = props.department
  }

  get eventType(): string {
    return 'program.created'
  }
}

/**
 * Published when a program is updated.
 */
export class ProgramUpdatedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programName: string
  readonly changes: Record<string, { from: unknown; to: unknown }>

  constructor(
    props: DomainEventProps & {
      universityId: string
      programName: string
      changes: Record<string, { from: unknown; to: unknown }>
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programName = props.programName
    this.changes = props.changes
  }

  get eventType(): string {
    return 'program.updated'
  }
}

/**
 * Published when program funding requirements are updated.
 */
export class ProgramFundingUpdatedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programId: string
  readonly previousTuitionCents: number
  readonly newTuitionCents: number
  readonly previousTotalCents: number
  readonly newTotalCents: number

  constructor(
    props: DomainEventProps & {
      universityId: string
      programId: string
      previousTuitionCents: number
      newTuitionCents: number
      previousTotalCents: number
      newTotalCents: number
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programId = props.programId
    this.previousTuitionCents = props.previousTuitionCents
    this.newTuitionCents = props.newTuitionCents
    this.previousTotalCents = props.previousTotalCents
    this.newTotalCents = props.newTotalCents
  }

  get eventType(): string {
    return 'program.funding_updated'
  }
}

/**
 * Published when a program is activated.
 */
export class ProgramActivatedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programName: string

  constructor(
    props: DomainEventProps & {
      universityId: string
      programName: string
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programName = props.programName
  }

  get eventType(): string {
    return 'program.activated'
  }
}

/**
 * Published when a program is deactivated.
 */
export class ProgramDeactivatedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programName: string
  readonly reason?: string
  readonly affectedApplicationCount: number

  constructor(
    props: DomainEventProps & {
      universityId: string
      programName: string
      reason?: string
      affectedApplicationCount: number
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programName = props.programName
    this.reason = props.reason
    this.affectedApplicationCount = props.affectedApplicationCount
  }

  get eventType(): string {
    return 'program.deactivated'
  }
}

/**
 * Published when an intake is added to a program.
 */
export class ProgramIntakeAddedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programId: string
  readonly intake: string
  readonly deadline?: string

  constructor(
    props: DomainEventProps & {
      universityId: string
      programId: string
      intake: string
      deadline?: string
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programId = props.programId
    this.intake = props.intake
    this.deadline = props.deadline
  }

  get eventType(): string {
    return 'program.intake_added'
  }
}

/**
 * Published when an intake is removed from a program.
 */
export class ProgramIntakeRemovedEvent extends BaseDomainEvent {
  readonly universityId: string
  readonly programId: string
  readonly intake: string
  readonly affectedApplicationCount: number

  constructor(
    props: DomainEventProps & {
      universityId: string
      programId: string
      intake: string
      affectedApplicationCount: number
    }
  ) {
    super(props)
    this.universityId = props.universityId
    this.programId = props.programId
    this.intake = props.intake
    this.affectedApplicationCount = props.affectedApplicationCount
  }

  get eventType(): string {
    return 'program.intake_removed'
  }
}
