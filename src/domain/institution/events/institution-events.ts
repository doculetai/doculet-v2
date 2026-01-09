/**
 * Institution Domain Events
 *
 * Events emitted by the Institution aggregate to notify other contexts
 * of important changes in the institution lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'

/**
 * Base props for institution events
 */
interface InstitutionEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Institution registered event
 */
export class InstitutionRegisteredEvent extends BaseDomainEvent {
  readonly eventType = 'institution.registered' as const
  readonly name: string
  readonly type: string
  readonly country: string
  readonly email: string

  constructor(
    props: InstitutionEventProps & {
      name: string
      type: string
      country: string
      email: string
    }
  ) {
    super(props)
    this.name = props.name
    this.type = props.type
    this.country = props.country
    this.email = props.email
  }
}

/**
 * Institution verified/activated event
 */
export class InstitutionVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.verified' as const
  readonly verifiedBy?: string

  constructor(
    props: InstitutionEventProps & {
      verifiedBy?: string
    }
  ) {
    super(props)
    this.verifiedBy = props.verifiedBy
  }
}

/**
 * Institution suspended event
 */
export class InstitutionSuspendedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.suspended' as const
  readonly reason: string
  readonly suspendedBy?: string

  constructor(
    props: InstitutionEventProps & {
      reason: string
      suspendedBy?: string
    }
  ) {
    super(props)
    this.reason = props.reason
    this.suspendedBy = props.suspendedBy
  }
}

/**
 * Institution rejected event
 */
export class InstitutionRejectedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.rejected' as const
  readonly reason: string
  readonly rejectedBy?: string

  constructor(
    props: InstitutionEventProps & {
      reason: string
      rejectedBy?: string
    }
  ) {
    super(props)
    this.reason = props.reason
    this.rejectedBy = props.rejectedBy
  }
}

/**
 * Institution reactivated event
 */
export class InstitutionReactivatedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.reactivated' as const
  readonly reactivatedBy?: string

  constructor(
    props: InstitutionEventProps & {
      reactivatedBy?: string
    }
  ) {
    super(props)
    this.reactivatedBy = props.reactivatedBy
  }
}

/**
 * Institution theme updated event
 */
export class InstitutionThemeUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.theme_updated' as const
  readonly updatedBy?: string

  constructor(
    props: InstitutionEventProps & {
      updatedBy?: string
    }
  ) {
    super(props)
    this.updatedBy = props.updatedBy
  }
}

/**
 * Institution profile updated event
 */
export class InstitutionProfileUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.profile_updated' as const
  readonly updatedFields: string[]
  readonly updatedBy?: string

  constructor(
    props: InstitutionEventProps & {
      updatedFields: string[]
      updatedBy?: string
    }
  ) {
    super(props)
    this.updatedFields = props.updatedFields
    this.updatedBy = props.updatedBy
  }
}

/**
 * Institution status changed event
 */
export class InstitutionStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'institution.status_changed' as const
  readonly previousStatus: string
  readonly newStatus: string
  readonly changedBy?: string

  constructor(
    props: InstitutionEventProps & {
      previousStatus: string
      newStatus: string
      changedBy?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.changedBy = props.changedBy
  }
}

/**
 * Type union of all institution events
 */
export type InstitutionEvent =
  | InstitutionRegisteredEvent
  | InstitutionVerifiedEvent
  | InstitutionSuspendedEvent
  | InstitutionRejectedEvent
  | InstitutionReactivatedEvent
  | InstitutionThemeUpdatedEvent
  | InstitutionProfileUpdatedEvent
  | InstitutionStatusChangedEvent
