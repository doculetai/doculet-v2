/**
 * User Domain Events
 *
 * Events emitted by the User aggregate to notify other contexts
 * of important changes in the user lifecycle.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'
import type { UserRoleType } from '../value-objects/user-role'
import type { ProfileStatusType } from '../value-objects/profile-status'

/**
 * Base props for user events
 */
interface UserEventProps {
  aggregateId: string
  aggregateType: string
  version: number
}

/**
 * Fired when a new user registers
 */
export class UserRegisteredEvent extends BaseDomainEvent {
  readonly eventType = 'user.registered' as const
  readonly email: string
  readonly role: UserRoleType
  readonly referralCode?: string

  constructor(
    props: UserEventProps & {
      email: string
      role: UserRoleType
      referralCode?: string
    }
  ) {
    super(props)
    this.email = props.email
    this.role = props.role
    this.referralCode = props.referralCode
  }
}

/**
 * Fired when user email is verified
 */
export class UserEmailVerifiedEvent extends BaseDomainEvent {
  readonly eventType = 'user.email_verified' as const
  readonly email: string

  constructor(props: UserEventProps & { email: string }) {
    super(props)
    this.email = props.email
  }
}

/**
 * Fired when user completes onboarding
 */
export class UserOnboardingCompletedEvent extends BaseDomainEvent {
  readonly eventType = 'user.onboarding_completed' as const
  readonly role: UserRoleType
  readonly completedSteps: string[]

  constructor(
    props: UserEventProps & {
      role: UserRoleType
      completedSteps: string[]
    }
  ) {
    super(props)
    this.role = props.role
    this.completedSteps = props.completedSteps
  }
}

/**
 * Fired when user profile is updated
 */
export class UserProfileUpdatedEvent extends BaseDomainEvent {
  readonly eventType = 'user.profile_updated' as const
  readonly updatedFields: string[]
  readonly previousValues?: Record<string, unknown>

  constructor(
    props: UserEventProps & {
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
 * Fired when user role changes
 */
export class UserRoleChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.role_changed' as const
  readonly previousRole: UserRoleType
  readonly newRole: UserRoleType
  readonly reason?: string

  constructor(
    props: UserEventProps & {
      previousRole: UserRoleType
      newRole: UserRoleType
      reason?: string
    }
  ) {
    super(props)
    this.previousRole = props.previousRole
    this.newRole = props.newRole
    this.reason = props.reason
  }
}

/**
 * Fired when user status changes
 */
export class UserStatusChangedEvent extends BaseDomainEvent {
  readonly eventType = 'user.status_changed' as const
  readonly previousStatus: ProfileStatusType
  readonly newStatus: ProfileStatusType
  readonly reason?: string

  constructor(
    props: UserEventProps & {
      previousStatus: ProfileStatusType
      newStatus: ProfileStatusType
      reason?: string
    }
  ) {
    super(props)
    this.previousStatus = props.previousStatus
    this.newStatus = props.newStatus
    this.reason = props.reason
  }
}

/**
 * Fired when user account is suspended
 */
export class UserSuspendedEvent extends BaseDomainEvent {
  readonly eventType = 'user.suspended' as const
  readonly reason: string
  readonly suspendedBy: string
  readonly suspendedUntil?: Date

  constructor(
    props: UserEventProps & {
      reason: string
      suspendedBy: string
      suspendedUntil?: Date
    }
  ) {
    super(props)
    this.reason = props.reason
    this.suspendedBy = props.suspendedBy
    this.suspendedUntil = props.suspendedUntil
  }
}

/**
 * Fired when user account is reactivated
 */
export class UserReactivatedEvent extends BaseDomainEvent {
  readonly eventType = 'user.reactivated' as const
  readonly reactivatedBy: string
  readonly reason?: string

  constructor(
    props: UserEventProps & {
      reactivatedBy: string
      reason?: string
    }
  ) {
    super(props)
    this.reactivatedBy = props.reactivatedBy
    this.reason = props.reason
  }
}

/**
 * Fired when user deactivates their account
 */
export class UserDeactivatedEvent extends BaseDomainEvent {
  readonly eventType = 'user.deactivated' as const
  readonly reason?: string
  readonly feedbackCategory?: string

  constructor(
    props: UserEventProps & {
      reason?: string
      feedbackCategory?: string
    }
  ) {
    super(props)
    this.reason = props.reason
    this.feedbackCategory = props.feedbackCategory
  }
}

/**
 * Fired when user account is deleted
 */
export class UserDeletedEvent extends BaseDomainEvent {
  readonly eventType = 'user.deleted' as const
  readonly deletedBy: string
  readonly reason?: string
  readonly dataRetentionDays: number

  constructor(
    props: UserEventProps & {
      deletedBy: string
      reason?: string
      dataRetentionDays: number
    }
  ) {
    super(props)
    this.deletedBy = props.deletedBy
    this.reason = props.reason
    this.dataRetentionDays = props.dataRetentionDays
  }
}

/**
 * Fired when user logs in
 */
export class UserLoggedInEvent extends BaseDomainEvent {
  readonly eventType = 'user.logged_in' as const
  readonly ipAddress?: string
  readonly userAgent?: string
  readonly deviceId?: string
  readonly location?: string

  constructor(
    props: UserEventProps & {
      ipAddress?: string
      userAgent?: string
      deviceId?: string
      location?: string
    }
  ) {
    super(props)
    this.ipAddress = props.ipAddress
    this.userAgent = props.userAgent
    this.deviceId = props.deviceId
    this.location = props.location
  }
}

/**
 * Fired when user logs out
 */
export class UserLoggedOutEvent extends BaseDomainEvent {
  readonly eventType = 'user.logged_out' as const
  readonly sessionId?: string
  readonly reason?: 'manual' | 'timeout' | 'forced'

  constructor(
    props: UserEventProps & {
      sessionId?: string
      reason?: 'manual' | 'timeout' | 'forced'
    }
  ) {
    super(props)
    this.sessionId = props.sessionId
    this.reason = props.reason
  }
}

/**
 * Fired when 2FA is enabled
 */
export class User2FAEnabledEvent extends BaseDomainEvent {
  readonly eventType = 'user.2fa_enabled' as const
  readonly method: 'totp' | 'sms' | 'email'

  constructor(
    props: UserEventProps & {
      method: 'totp' | 'sms' | 'email'
    }
  ) {
    super(props)
    this.method = props.method
  }
}

/**
 * Fired when 2FA is disabled
 */
export class User2FADisabledEvent extends BaseDomainEvent {
  readonly eventType = 'user.2fa_disabled' as const
  readonly disabledBy: string
  readonly reason?: string

  constructor(
    props: UserEventProps & {
      disabledBy: string
      reason?: string
    }
  ) {
    super(props)
    this.disabledBy = props.disabledBy
    this.reason = props.reason
  }
}
