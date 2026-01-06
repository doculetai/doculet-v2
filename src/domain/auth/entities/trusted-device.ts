/**
 * TrustedDevice Entity
 *
 * Represents a device that the user has marked as trusted.
 * Trusted devices may have reduced 2FA requirements.
 */

import { Entity, EntityId } from '@/domain/shared/entities'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import { DeviceFingerprint } from '../value-objects/device-fingerprint'

export interface TrustedDeviceProps {
  readonly userId: string
  readonly fingerprint: DeviceFingerprint
  readonly deviceName: string
  readonly lastUsedAt: Date
  readonly createdAt: Date
  readonly expiresAt?: Date
}

const DEFAULT_TRUST_DURATION_DAYS = 30

export class TrustedDevice extends Entity<EntityId> {
  private readonly _userId: string
  private readonly _fingerprint: DeviceFingerprint
  private readonly _deviceName: string
  private _lastUsedAt: Date
  private readonly _createdAt: Date
  private readonly _expiresAt?: Date

  private constructor(id: EntityId, props: TrustedDeviceProps) {
    super(id)
    this._userId = props.userId
    this._fingerprint = props.fingerprint
    this._deviceName = props.deviceName
    this._lastUsedAt = props.lastUsedAt
    this._createdAt = props.createdAt
    this._expiresAt = props.expiresAt
  }

  /**
   * Get the user ID
   */
  get userId(): string {
    return this._userId
  }

  /**
   * Get the device fingerprint
   */
  get fingerprint(): DeviceFingerprint {
    return this._fingerprint
  }

  /**
   * Get the device name
   */
  get deviceName(): string {
    return this._deviceName
  }

  /**
   * Get the last used timestamp
   */
  get lastUsedAt(): Date {
    return this._lastUsedAt
  }

  /**
   * Get the creation timestamp
   */
  get createdAt(): Date {
    return this._createdAt
  }

  /**
   * Get the expiration timestamp
   */
  get expiresAt(): Date | undefined {
    return this._expiresAt
  }

  /**
   * Check if the device trust has expired
   */
  get isExpired(): boolean {
    if (!this._expiresAt) return false
    return new Date() > this._expiresAt
  }

  /**
   * Check if the device is still valid (not expired)
   */
  get isValid(): boolean {
    return !this.isExpired
  }

  /**
   * Create a new trusted device
   * Validates all invariants before creating the entity
   */
  static create(
    userId: string,
    fingerprint: DeviceFingerprint,
    deviceName: string,
    trustDurationDays: number = DEFAULT_TRUST_DURATION_DAYS
  ): Result<TrustedDevice, ValidationError> {
    // Validate userId
    if (!userId || typeof userId !== 'string' || userId.trim() === '') {
      return Result.fail(new ValidationError('User ID is required', 'userId'))
    }

    // Validate userId format (should be a valid UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(userId)) {
      return Result.fail(new ValidationError('User ID must be a valid UUID', 'userId'))
    }

    // Validate fingerprint
    if (!fingerprint) {
      return Result.fail(new ValidationError('Device fingerprint is required', 'fingerprint'))
    }

    // Validate deviceName
    if (!deviceName || typeof deviceName !== 'string' || deviceName.trim() === '') {
      return Result.fail(new ValidationError('Device name is required', 'deviceName'))
    }

    if (deviceName.length > 100) {
      return Result.fail(new ValidationError('Device name must be 100 characters or less', 'deviceName'))
    }

    // Validate trustDurationDays
    if (trustDurationDays <= 0 || trustDurationDays > 365) {
      return Result.fail(new ValidationError('Trust duration must be between 1 and 365 days', 'trustDurationDays'))
    }

    const now = new Date()
    const expiresAt = new Date(now.getTime() + trustDurationDays * 24 * 60 * 60 * 1000)

    return Result.ok(
      new TrustedDevice(EntityId.generate(), {
        userId,
        fingerprint,
        deviceName,
        lastUsedAt: now,
        createdAt: now,
        expiresAt,
      })
    )
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(id: string, props: TrustedDeviceProps): Result<TrustedDevice, ValidationError> {
    if (!id || typeof id !== 'string') {
      return Result.fail(new ValidationError('ID is required for reconstitution', 'id'))
    }

    if (!props.userId || !props.fingerprint || !props.deviceName) {
      return Result.fail(new ValidationError('Required fields missing for reconstitution', 'props'))
    }

    return Result.ok(new TrustedDevice(EntityId.fromString(id), props))
  }

  /**
   * Update last used timestamp
   */
  recordUsage(): void {
    this._lastUsedAt = new Date()
  }

  /**
   * Check if this device matches the given fingerprint
   */
  matchesFingerprint(fingerprint: DeviceFingerprint): boolean {
    return this._fingerprint.equals(fingerprint) || this._fingerprint.isSimilarTo(fingerprint)
  }

  /**
   * Convert to plain object for persistence
   */
  toPlainObject(): {
    id: string
    userId: string
    fingerprint: ReturnType<DeviceFingerprint['toJSON']>
    deviceName: string
    lastUsedAt: Date
    createdAt: Date
    expiresAt?: Date
  } {
    return {
      id: this._id.value,
      userId: this._userId,
      fingerprint: this._fingerprint.toJSON(),
      deviceName: this._deviceName,
      lastUsedAt: this._lastUsedAt,
      createdAt: this._createdAt,
      expiresAt: this._expiresAt,
    }
  }
}
