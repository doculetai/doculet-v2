/**
 * ActorInfo Value Object
 *
 * Contains information about who performed an audited action.
 * Captures user context, session info, and network details.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

interface ActorInfoProps {
  userId: string
  userRole: string
  ipAddress?: string
  userAgent?: string
  sessionId?: string
  impersonatedBy?: string
}

export class ActorInfo {
  private readonly _userId: string
  private readonly _userRole: string
  private readonly _ipAddress: string | null
  private readonly _userAgent: string | null
  private readonly _sessionId: string | null
  private readonly _impersonatedBy: string | null

  private constructor(props: {
    userId: string
    userRole: string
    ipAddress: string | null
    userAgent: string | null
    sessionId: string | null
    impersonatedBy: string | null
  }) {
    this._userId = props.userId
    this._userRole = props.userRole
    this._ipAddress = props.ipAddress
    this._userAgent = props.userAgent
    this._sessionId = props.sessionId
    this._impersonatedBy = props.impersonatedBy
  }

  get userId(): string {
    return this._userId
  }

  get userRole(): string {
    return this._userRole
  }

  get ipAddress(): string | null {
    return this._ipAddress
  }

  get userAgent(): string | null {
    return this._userAgent
  }

  get sessionId(): string | null {
    return this._sessionId
  }

  get impersonatedBy(): string | null {
    return this._impersonatedBy
  }

  get isImpersonated(): boolean {
    return this._impersonatedBy !== null
  }

  /**
   * Get a masked IP address for display (preserves first two octets for IPv4)
   */
  get maskedIpAddress(): string | null {
    if (!this._ipAddress) return null

    if (this._ipAddress.includes('.')) {
      // IPv4
      const parts = this._ipAddress.split('.')
      return `${parts[0]}.${parts[1]}.*.*`
    }

    if (this._ipAddress.includes(':')) {
      // IPv6 - mask last 4 groups
      const parts = this._ipAddress.split(':')
      return parts.slice(0, 4).join(':') + ':*:*:*:*'
    }

    return '***'
  }

  /**
   * Get a shortened user agent for display
   */
  get shortUserAgent(): string | null {
    if (!this._userAgent) return null

    // Extract browser and OS info
    const browserMatch = this._userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/)
    const osMatch = this._userAgent.match(/(Windows|Mac OS|Linux|Android|iOS)[\s\d.]*/)

    const browser = browserMatch ? browserMatch[0] : 'Unknown Browser'
    const os = osMatch ? osMatch[0] : 'Unknown OS'

    return `${browser} on ${os}`
  }

  static create(props: ActorInfoProps): Result<ActorInfo, ValidationError> {
    if (!props.userId || typeof props.userId !== 'string') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    if (!props.userRole || typeof props.userRole !== 'string') {
      return Result.fail(new ValidationError('User role is required', 'userRole'))
    }

    // Validate IP address format if provided
    if (props.ipAddress) {
      const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/
      const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/
      if (!ipv4Regex.test(props.ipAddress) && !ipv6Regex.test(props.ipAddress)) {
        return Result.fail(new ValidationError('Invalid IP address format', 'ipAddress'))
      }
    }

    return Result.ok(
      new ActorInfo({
        userId: props.userId,
        userRole: props.userRole,
        ipAddress: props.ipAddress ?? null,
        userAgent: props.userAgent ?? null,
        sessionId: props.sessionId ?? null,
        impersonatedBy: props.impersonatedBy ?? null,
      })
    )
  }

  static system(): ActorInfo {
    return new ActorInfo({
      userId: 'system',
      userRole: 'system',
      ipAddress: null,
      userAgent: null,
      sessionId: null,
      impersonatedBy: null,
    })
  }

  static fromObject(data: ActorInfoProps): ActorInfo {
    return new ActorInfo({
      userId: data.userId,
      userRole: data.userRole,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      sessionId: data.sessionId ?? null,
      impersonatedBy: data.impersonatedBy ?? null,
    })
  }

  equals(other: ActorInfo): boolean {
    return (
      this._userId === other._userId &&
      this._userRole === other._userRole &&
      this._ipAddress === other._ipAddress &&
      this._sessionId === other._sessionId
    )
  }

  toJSON(): Record<string, unknown> {
    return {
      userId: this._userId,
      userRole: this._userRole,
      ipAddress: this._ipAddress,
      userAgent: this._userAgent,
      sessionId: this._sessionId,
      impersonatedBy: this._impersonatedBy,
    }
  }
}
