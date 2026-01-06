/**
 * Device Fingerprint Service
 *
 * Generates and manages device fingerprints for session tracking
 * and suspicious activity detection.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

/**
 * Device fingerprint data from client
 */
export interface DeviceFingerprintInput {
  readonly userAgent?: string
  readonly ipAddress?: string
  readonly screenResolution?: string
  readonly timezone?: string
  readonly language?: string
  readonly platform?: string
  readonly colorDepth?: number
  readonly touchSupport?: boolean
  readonly cookiesEnabled?: boolean
}

/**
 * Processed device fingerprint
 */
export interface ProcessedFingerprint {
  readonly hash: string
  readonly components: DeviceFingerprintInput
  readonly createdAt: Date
}

/**
 * Device fingerprint service interface
 */
export interface IDeviceFingerprintService {
  generateFingerprint(input: DeviceFingerprintInput): Promise<ProcessedFingerprint>
  compareFingerprints(hash1: string, hash2: string): boolean
  isSuspiciousChange(oldFingerprint: ProcessedFingerprint, newFingerprint: ProcessedFingerprint): boolean
}

/**
 * Device fingerprint service implementation
 */
export class DeviceFingerprintService implements IDeviceFingerprintService {
  /**
   * Generate a fingerprint hash from device data
   */
  async generateFingerprint(input: DeviceFingerprintInput): Promise<ProcessedFingerprint> {
    const hash = await this.computeHash(input)

    return {
      hash,
      components: input,
      createdAt: new Date(),
    }
  }

  /**
   * Compare two fingerprint hashes
   */
  compareFingerprints(hash1: string, hash2: string): boolean {
    return hash1 === hash2
  }

  /**
   * Determine if a fingerprint change is suspicious
   * Suspicious changes include significant platform changes while other
   * identifying factors remain the same
   */
  isSuspiciousChange(
    oldFingerprint: ProcessedFingerprint,
    newFingerprint: ProcessedFingerprint
  ): boolean {
    const old = oldFingerprint.components
    const current = newFingerprint.components

    // Same IP but completely different device - suspicious
    if (
      old.ipAddress === current.ipAddress &&
      old.platform !== current.platform &&
      old.userAgent !== current.userAgent
    ) {
      return true
    }

    // Same user agent but different platform - suspicious (possible spoofing)
    if (
      old.userAgent === current.userAgent &&
      old.platform !== current.platform
    ) {
      return true
    }

    // Major timezone shift (more than 6 hours) with same device - suspicious
    if (old.timezone && current.timezone && old.timezone !== current.timezone) {
      const oldOffset = this.parseTimezoneOffset(old.timezone)
      const newOffset = this.parseTimezoneOffset(current.timezone)

      if (oldOffset !== null && newOffset !== null) {
        const hourDiff = Math.abs(oldOffset - newOffset) / 60
        if (hourDiff > 6) {
          return true
        }
      }
    }

    return false
  }

  /**
   * Compute a SHA-256 hash from device data
   */
  private async computeHash(input: DeviceFingerprintInput): Promise<string> {
    const components = [
      input.userAgent ?? '',
      input.screenResolution ?? '',
      input.timezone ?? '',
      input.language ?? '',
      input.platform ?? '',
      String(input.colorDepth ?? ''),
      String(input.touchSupport ?? ''),
      String(input.cookiesEnabled ?? ''),
    ]

    const combined = components.join('|')
    const encoder = new TextEncoder()
    const data = encoder.encode(combined)
    const hashBuffer = await crypto.subtle.digest('SHA-256', data)
    const hashArray = Array.from(new Uint8Array(hashBuffer))

    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('')
  }

  /**
   * Parse timezone offset from string (e.g., "UTC+5:30" or "America/New_York")
   */
  private parseTimezoneOffset(timezone: string): number | null {
    // Try to parse UTC offset format
    const utcMatch = timezone.match(/UTC([+-])(\d{1,2}):?(\d{2})?/)
    if (utcMatch) {
      const sign = utcMatch[1] === '+' ? 1 : -1
      const hoursStr = utcMatch[2]
      if (hoursStr === undefined) {
        return null
      }
      const hours = parseInt(hoursStr, 10)
      const minutes = parseInt(utcMatch[3] ?? '0', 10)
      return sign * (hours * 60 + minutes)
    }

    // For IANA timezone names, we can't easily calculate offset without a library
    return null
  }
}

/**
 * Validate device fingerprint input
 */
export function validateFingerprintInput(
  input: DeviceFingerprintInput
): Result<DeviceFingerprintInput, ValidationError> {
  if (!input.userAgent && !input.ipAddress) {
    return Result.fail(
      new ValidationError(
        'At least user agent or IP address is required for fingerprinting',
        'deviceFingerprint'
      )
    )
  }

  return Result.ok(input)
}

/**
 * Extract device fingerprint data from request headers
 */
export function extractFingerprintFromHeaders(headers: Headers): DeviceFingerprintInput {
  return {
    userAgent: headers.get('user-agent') ?? undefined,
    ipAddress: headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
               headers.get('x-real-ip') ?? undefined,
    language: headers.get('accept-language')?.split(',')[0] ?? undefined,
  }
}

/**
 * Create a device fingerprint service instance
 */
export function createDeviceFingerprintService(): DeviceFingerprintService {
  return new DeviceFingerprintService()
}
