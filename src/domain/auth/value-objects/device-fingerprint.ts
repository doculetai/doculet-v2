/**
 * DeviceFingerprint Value Object
 *
 * Immutable value object representing a device fingerprint.
 * Used for identifying trusted devices and tracking sessions.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

export interface DeviceFingerprintData {
  readonly userAgent?: string
  readonly ipAddress?: string
  readonly screenResolution?: string
  readonly timezone?: string
  readonly language?: string
  readonly platform?: string
}

export class DeviceFingerprint {
  private readonly _hash: string
  private readonly _userAgent?: string
  private readonly _ipAddress?: string
  private readonly _screenResolution?: string
  private readonly _timezone?: string
  private readonly _language?: string
  private readonly _platform?: string

  private constructor(hash: string, data: DeviceFingerprintData) {
    this._hash = hash
    this._userAgent = data.userAgent
    this._ipAddress = data.ipAddress
    this._screenResolution = data.screenResolution
    this._timezone = data.timezone
    this._language = data.language
    this._platform = data.platform
  }

  /**
   * Get the fingerprint hash
   */
  get hash(): string {
    return this._hash
  }

  /**
   * Get the user agent
   */
  get userAgent(): string | undefined {
    return this._userAgent
  }

  /**
   * Get the IP address
   */
  get ipAddress(): string | undefined {
    return this._ipAddress
  }

  /**
   * Get the screen resolution
   */
  get screenResolution(): string | undefined {
    return this._screenResolution
  }

  /**
   * Get the timezone
   */
  get timezone(): string | undefined {
    return this._timezone
  }

  /**
   * Get the language
   */
  get language(): string | undefined {
    return this._language
  }

  /**
   * Get the platform
   */
  get platform(): string | undefined {
    return this._platform
  }

  /**
   * Create a new device fingerprint
   */
  static create(data: DeviceFingerprintData): Result<DeviceFingerprint, ValidationError> {
    if (!data.userAgent && !data.ipAddress) {
      return Result.fail(
        new ValidationError(
          'At least user agent or IP address is required for device fingerprint',
          'deviceFingerprint'
        )
      )
    }

    const hash = DeviceFingerprint.computeHash(data)
    return Result.ok(new DeviceFingerprint(hash, data))
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(hash: string, data: DeviceFingerprintData): DeviceFingerprint {
    return new DeviceFingerprint(hash, data)
  }

  /**
   * Create from just the hash (for comparison)
   */
  static fromHash(hash: string): DeviceFingerprint {
    return new DeviceFingerprint(hash, {})
  }

  /**
   * Compute a hash from device data
   */
  private static computeHash(data: DeviceFingerprintData): string {
    const parts = [
      data.userAgent ?? '',
      data.screenResolution ?? '',
      data.timezone ?? '',
      data.language ?? '',
      data.platform ?? '',
    ]

    const combined = parts.join('|')
    // Simple hash for fingerprinting (not cryptographic)
    let hash = 0
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return Math.abs(hash).toString(16).padStart(16, '0')
  }

  /**
   * Check if this fingerprint matches another (fuzzy match)
   * Allows for minor variations while detecting significant changes
   */
  isSimilarTo(other: DeviceFingerprint): boolean {
    // Hash match is definitive
    if (this._hash === other._hash) return true

    // Platform and timezone should match
    if (this._platform !== other._platform) return false
    if (this._timezone !== other._timezone) return false
    if (this._language !== other._language) return false

    return true
  }

  /**
   * Check exact equality
   */
  equals(other: DeviceFingerprint): boolean {
    return this._hash === other._hash
  }

  /**
   * String representation
   */
  toString(): string {
    return this._hash
  }

  /**
   * JSON serialization
   */
  toJSON(): {
    hash: string
    userAgent?: string
    ipAddress?: string
    screenResolution?: string
    timezone?: string
    language?: string
    platform?: string
  } {
    return {
      hash: this._hash,
      userAgent: this._userAgent,
      ipAddress: this._ipAddress,
      screenResolution: this._screenResolution,
      timezone: this._timezone,
      language: this._language,
      platform: this._platform,
    }
  }
}
