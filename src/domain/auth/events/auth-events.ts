/**
 * Auth Domain Events
 *
 * Domain events for authentication-related state changes.
 */

import { BaseDomainEvent } from '@/domain/shared/entities/aggregate-root'

/**
 * User logged in event
 */
export class UserLoggedInEvent extends BaseDomainEvent {
  readonly eventType = 'auth.user_logged_in'
  readonly email: string
  readonly method: 'password' | 'magic_link' | 'google' | 'totp'
  readonly ipAddress?: string
  readonly userAgent?: string
  readonly deviceFingerprint?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    email: string
    method: 'password' | 'magic_link' | 'google' | 'totp'
    ipAddress?: string
    userAgent?: string
    deviceFingerprint?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.email = props.email
    this.method = props.method
    this.ipAddress = props.ipAddress
    this.userAgent = props.userAgent
    this.deviceFingerprint = props.deviceFingerprint
  }
}

/**
 * User logged out event
 */
export class UserLoggedOutEvent extends BaseDomainEvent {
  readonly eventType = 'auth.user_logged_out'
  readonly reason: 'manual' | 'timeout' | 'forced' | 'all_sessions'
  readonly sessionId?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    reason: 'manual' | 'timeout' | 'forced' | 'all_sessions'
    sessionId?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.reason = props.reason
    this.sessionId = props.sessionId
  }
}

/**
 * Password changed event
 */
export class PasswordChangedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.password_changed'
  readonly method: 'user_initiated' | 'reset' | 'admin'
  readonly ipAddress?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    method: 'user_initiated' | 'reset' | 'admin'
    ipAddress?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.method = props.method
    this.ipAddress = props.ipAddress
  }
}

/**
 * Password reset requested event
 */
export class PasswordResetRequestedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.password_reset_requested'
  readonly email: string
  readonly ipAddress?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    email: string
    ipAddress?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.email = props.email
    this.ipAddress = props.ipAddress
  }
}

/**
 * TOTP enabled event
 */
export class TotpEnabledEvent extends BaseDomainEvent {
  readonly eventType = 'auth.totp_enabled'
  readonly ipAddress?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    ipAddress?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.ipAddress = props.ipAddress
  }
}

/**
 * TOTP disabled event
 */
export class TotpDisabledEvent extends BaseDomainEvent {
  readonly eventType = 'auth.totp_disabled'
  readonly disabledBy: 'user' | 'admin'
  readonly ipAddress?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    disabledBy: 'user' | 'admin'
    ipAddress?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.disabledBy = props.disabledBy
    this.ipAddress = props.ipAddress
  }
}

/**
 * Magic link requested event
 */
export class MagicLinkRequestedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.magic_link_requested'
  readonly email: string
  readonly ipAddress?: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    email: string
    ipAddress?: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.email = props.email
    this.ipAddress = props.ipAddress
  }
}

/**
 * Session created event
 */
export class SessionCreatedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.session_created'
  readonly sessionId: string
  readonly deviceFingerprint?: string
  readonly ipAddress?: string
  readonly userAgent?: string
  readonly expiresAt: Date

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    sessionId: string
    deviceFingerprint?: string
    ipAddress?: string
    userAgent?: string
    expiresAt: Date
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.sessionId = props.sessionId
    this.deviceFingerprint = props.deviceFingerprint
    this.ipAddress = props.ipAddress
    this.userAgent = props.userAgent
    this.expiresAt = props.expiresAt
  }
}

/**
 * Session terminated event
 */
export class SessionTerminatedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.session_terminated'
  readonly sessionId: string
  readonly reason: 'logout' | 'expired' | 'revoked' | 'security'

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    sessionId: string
    reason: 'logout' | 'expired' | 'revoked' | 'security'
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.sessionId = props.sessionId
    this.reason = props.reason
  }
}

/**
 * All sessions terminated event
 */
export class AllSessionsTerminatedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.all_sessions_terminated'
  readonly sessionCount: number
  readonly triggeredBy: 'user' | 'admin' | 'security'

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    sessionCount: number
    triggeredBy: 'user' | 'admin' | 'security'
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.sessionCount = props.sessionCount
    this.triggeredBy = props.triggeredBy
  }
}

/**
 * Login attempt failed event
 */
export class LoginAttemptFailedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.login_attempt_failed'
  readonly email: string
  readonly reason: 'invalid_credentials' | 'account_locked' | 'totp_failed'
  readonly ipAddress?: string
  readonly attemptCount: number

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    email: string
    reason: 'invalid_credentials' | 'account_locked' | 'totp_failed'
    ipAddress?: string
    attemptCount: number
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.email = props.email
    this.reason = props.reason
    this.ipAddress = props.ipAddress
    this.attemptCount = props.attemptCount
  }
}

/**
 * Device trusted event
 */
export class DeviceTrustedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.device_trusted'
  readonly deviceFingerprint: string
  readonly deviceName: string

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    deviceFingerprint: string
    deviceName: string
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.deviceFingerprint = props.deviceFingerprint
    this.deviceName = props.deviceName
  }
}

/**
 * Device untrusted event
 */
export class DeviceUntrustedEvent extends BaseDomainEvent {
  readonly eventType = 'auth.device_untrusted'
  readonly deviceFingerprint: string
  readonly reason: 'user_revoked' | 'expired' | 'security'

  constructor(props: {
    aggregateId: string
    aggregateType: string
    version: number
    deviceFingerprint: string
    reason: 'user_revoked' | 'expired' | 'security'
  }) {
    super({
      aggregateId: props.aggregateId,
      aggregateType: props.aggregateType,
      version: props.version,
    })
    this.deviceFingerprint = props.deviceFingerprint
    this.reason = props.reason
  }
}
