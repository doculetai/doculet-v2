/**
 * AuthSession Aggregate Root
 *
 * Represents an authenticated user session.
 * Sessions expire after 24 hours of inactivity.
 */

import { AggregateRoot } from '@/domain/shared/entities/aggregate-root'
import { EntityId } from '@/domain/shared/entities/entity'
import { Result } from '@/domain/shared/types/result'
import { SessionToken } from '../value-objects/session-token'
import { DeviceFingerprint } from '../value-objects/device-fingerprint'
import {
  SessionCreatedEvent,
  SessionTerminatedEvent,
} from '../events/auth-events'
import { SessionExpiredError, SessionNotFoundError, InvalidSessionError } from '../errors/auth-errors'

/**
 * Session status
 */
export type SessionStatus = 'active' | 'expired' | 'revoked'

/**
 * Session state for persistence
 */
export interface AuthSessionState {
  id: string
  version: number
  userId: string
  token: string
  deviceFingerprint?: string
  ipAddress?: string
  userAgent?: string
  status: SessionStatus
  createdAt: Date
  expiresAt: Date
  lastActivityAt: Date
  revokedAt?: Date
  revokedReason?: string
}

/**
 * Props for creating a new session
 */
interface CreateSessionProps {
  userId: string
  deviceFingerprint?: DeviceFingerprint
  ipAddress?: string
  userAgent?: string
}

/**
 * Session inactivity timeout in hours
 */
const SESSION_TIMEOUT_HOURS = 24

export class AuthSession extends AggregateRoot<EntityId> {
  private _userId: string
  private _token: SessionToken
  private _deviceFingerprint?: DeviceFingerprint
  private _ipAddress?: string
  private _userAgent?: string
  private _status: SessionStatus
  private _createdAt: Date
  private _expiresAt: Date
  private _lastActivityAt: Date
  private _revokedAt?: Date
  private _revokedReason?: string

  private constructor(
    id: EntityId,
    userId: string,
    token: SessionToken,
    status: SessionStatus,
    createdAt: Date,
    expiresAt: Date,
    lastActivityAt: Date,
    version: number,
    deviceFingerprint?: DeviceFingerprint,
    ipAddress?: string,
    userAgent?: string
  ) {
    super(id, version)
    this._userId = userId
    this._token = token
    this._deviceFingerprint = deviceFingerprint
    this._ipAddress = ipAddress
    this._userAgent = userAgent
    this._status = status
    this._createdAt = createdAt
    this._expiresAt = expiresAt
    this._lastActivityAt = lastActivityAt
  }

  // ============ Aggregate Type ============

  protected get aggregateType(): string {
    return 'AuthSession'
  }

  // ============ Getters ============

  get userId(): string {
    return this._userId
  }

  get token(): SessionToken {
    return this._token
  }

  get tokenValue(): string {
    return this._token.token
  }

  get deviceFingerprint(): DeviceFingerprint | undefined {
    return this._deviceFingerprint
  }

  get ipAddress(): string | undefined {
    return this._ipAddress
  }

  get userAgent(): string | undefined {
    return this._userAgent
  }

  get status(): SessionStatus {
    return this._status
  }

  get createdAt(): Date {
    return this._createdAt
  }

  get expiresAt(): Date {
    return this._expiresAt
  }

  get lastActivityAt(): Date {
    return this._lastActivityAt
  }

  get revokedAt(): Date | undefined {
    return this._revokedAt
  }

  get revokedReason(): string | undefined {
    return this._revokedReason
  }

  get isActive(): boolean {
    return this._status === 'active' && !this.isExpired
  }

  get isExpired(): boolean {
    return new Date() > this._expiresAt
  }

  get isRevoked(): boolean {
    return this._status === 'revoked'
  }

  get remainingTimeMs(): number {
    return Math.max(0, this._expiresAt.getTime() - Date.now())
  }

  // ============ Factory Methods ============

  /**
   * Create a new session
   * Validates all invariants before creating the session
   */
  static create(props: CreateSessionProps): Result<AuthSession, InvalidSessionError> {
    // Validate required fields
    if (!props.userId || typeof props.userId !== 'string' || props.userId.trim() === '') {
      return Result.fail(new InvalidSessionError('User ID is required', 'userId'))
    }

    // Validate userId format (should be a valid UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(props.userId)) {
      return Result.fail(new InvalidSessionError('User ID must be a valid UUID', 'userId'))
    }

    const id = EntityId.generate()
    const token = SessionToken.generate()
    const now = new Date()
    const expiresAt = new Date(now.getTime() + SESSION_TIMEOUT_HOURS * 60 * 60 * 1000)

    const session = new AuthSession(
      id,
      props.userId,
      token,
      'active',
      now,
      expiresAt,
      now,
      1,
      props.deviceFingerprint,
      props.ipAddress,
      props.userAgent
    )

    session.addDomainEvent(
      new SessionCreatedEvent({
        aggregateId: id.value,
        aggregateType: 'AuthSession',
        version: 1,
        sessionId: id.value,
        deviceFingerprint: props.deviceFingerprint?.hash,
        ipAddress: props.ipAddress,
        userAgent: props.userAgent,
        expiresAt,
      })
    )

    return Result.ok(session)
  }

  /**
   * Reconstitute from persistence
   */
  static fromState(state: AuthSessionState): Result<AuthSession, SessionNotFoundError> {
    const tokenResult = SessionToken.fromPersistence({
      token: state.token,
      createdAt: state.createdAt,
      expiresAt: state.expiresAt,
      lastActivityAt: state.lastActivityAt,
    })

    let deviceFingerprint: DeviceFingerprint | undefined
    if (state.deviceFingerprint) {
      deviceFingerprint = DeviceFingerprint.fromHash(state.deviceFingerprint)
    }

    const session = new AuthSession(
      EntityId.fromString(state.id),
      state.userId,
      tokenResult,
      state.status,
      state.createdAt,
      state.expiresAt,
      state.lastActivityAt,
      state.version,
      deviceFingerprint,
      state.ipAddress,
      state.userAgent
    )

    session._revokedAt = state.revokedAt
    session._revokedReason = state.revokedReason

    return Result.ok(session)
  }

  // ============ Commands ============

  /**
   * Refresh session activity and extend expiry
   */
  touch(): Result<void, SessionExpiredError> {
    if (this.isExpired || this.isRevoked) {
      return Result.fail(new SessionExpiredError())
    }

    const now = new Date()
    this._lastActivityAt = now
    this._expiresAt = new Date(now.getTime() + SESSION_TIMEOUT_HOURS * 60 * 60 * 1000)
    this._token.touch()

    return Result.ok(undefined)
  }

  /**
   * Revoke the session
   */
  revoke(reason: 'logout' | 'expired' | 'revoked' | 'security'): Result<void, SessionExpiredError> {
    if (this._status === 'revoked') {
      return Result.ok(undefined) // Already revoked, idempotent
    }

    this._status = 'revoked'
    this._revokedAt = new Date()
    this._revokedReason = reason

    this.addDomainEvent(
      new SessionTerminatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        sessionId: this._id.value,
        reason,
      })
    )

    return Result.ok(undefined)
  }

  /**
   * Mark session as expired
   */
  expire(): void {
    if (this._status !== 'active') return

    this._status = 'expired'

    this.addDomainEvent(
      new SessionTerminatedEvent({
        aggregateId: this._id.value,
        aggregateType: this.aggregateType,
        version: this.version,
        sessionId: this._id.value,
        reason: 'expired',
      })
    )
  }

  /**
   * Validate session token
   */
  validateToken(tokenString: string): boolean {
    return this._token.matches(tokenString) && this.isActive
  }

  // ============ Serialization ============

  toState(): AuthSessionState {
    return {
      id: this._id.value,
      version: this.version,
      userId: this._userId,
      token: this._token.token,
      deviceFingerprint: this._deviceFingerprint?.hash,
      ipAddress: this._ipAddress,
      userAgent: this._userAgent,
      status: this._status,
      createdAt: this._createdAt,
      expiresAt: this._expiresAt,
      lastActivityAt: this._lastActivityAt,
      revokedAt: this._revokedAt,
      revokedReason: this._revokedReason,
    }
  }
}
