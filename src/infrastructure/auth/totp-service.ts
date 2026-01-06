/**
 * TOTP Service
 *
 * Handles Time-based One-Time Password (TOTP) operations using the otpauth library.
 * Implements TOTP generation, verification, and backup code management.
 */

import { TOTP, Secret } from 'otpauth'
import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'
import type { TotpSecret } from './types'

const TOTP_ISSUER = 'Doculet'
const TOTP_DIGITS = 6
const TOTP_PERIOD = 30
const TOTP_ALGORITHM = 'SHA1'
const BACKUP_CODE_COUNT = 10
const BACKUP_CODE_LENGTH = 8

/**
 * TOTP service interface
 */
export interface ITotpService {
  generateSecret(email: string): TotpSecret
  generateQRCodeUri(secret: TotpSecret): string
  verifyToken(secret: string, token: string, window?: number): boolean
  generateBackupCodes(count?: number): string[]
  validateBackupCode(codes: string[], inputCode: string): { valid: boolean; remainingCodes: string[] }
}

/**
 * TOTP service implementation
 */
export class TotpService implements ITotpService {
  private readonly issuer: string

  constructor(issuer: string = TOTP_ISSUER) {
    this.issuer = issuer
  }

  /**
   * Generate a new TOTP secret for a user
   */
  generateSecret(email: string): TotpSecret {
    // Generate a random secret
    const secret = new Secret({ size: 20 })

    // Create TOTP instance
    const totp = new TOTP({
      issuer: this.issuer,
      label: email,
      algorithm: TOTP_ALGORITHM,
      digits: TOTP_DIGITS,
      period: TOTP_PERIOD,
      secret,
    })

    return {
      secret: secret.base32,
      issuer: this.issuer,
      accountName: email,
      uri: totp.toString(),
    }
  }

  /**
   * Get the QR code URI for a TOTP secret
   */
  generateQRCodeUri(secret: TotpSecret): string {
    const totp = new TOTP({
      issuer: secret.issuer,
      label: secret.accountName,
      algorithm: TOTP_ALGORITHM,
      digits: TOTP_DIGITS,
      period: TOTP_PERIOD,
      secret: Secret.fromBase32(secret.secret),
    })

    return totp.toString()
  }

  /**
   * Verify a TOTP token
   */
  verifyToken(secret: string, token: string, window: number = 1): boolean {
    try {
      const totp = new TOTP({
        issuer: this.issuer,
        algorithm: TOTP_ALGORITHM,
        digits: TOTP_DIGITS,
        period: TOTP_PERIOD,
        secret: Secret.fromBase32(secret),
      })

      // Generate valid tokens for the window
      const now = Math.floor(Date.now() / 1000)
      const timeSteps = [now]

      // Add past and future time steps based on window
      for (let i = 1; i <= window; i++) {
        timeSteps.push(now - i * TOTP_PERIOD)
        timeSteps.push(now + i * TOTP_PERIOD)
      }

      // Check if the token matches any of the valid time steps
      for (const timestamp of timeSteps) {
        const validToken = totp.generate({ timestamp })
        if (validToken === token) {
          return true
        }
      }

      return false
    } catch (error) {
      console.error('[TotpService] verifyToken error:', error)
      return false
    }
  }

  /**
   * Generate backup codes
   */
  generateBackupCodes(count: number = BACKUP_CODE_COUNT): string[] {
    const codes: string[] = []
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

    for (let i = 0; i < count; i++) {
      let code = ''
      const bytes = new Uint8Array(BACKUP_CODE_LENGTH)
      crypto.getRandomValues(bytes)

      for (let j = 0; j < BACKUP_CODE_LENGTH; j++) {
        const byteVal = bytes[j]
        if (byteVal !== undefined) {
          code += chars[byteVal % chars.length]
        }
      }

      // Format as XXXX-XXXX for readability
      codes.push(`${code.substring(0, 4)}-${code.substring(4)}`)
    }

    return codes
  }

  /**
   * Validate a backup code and return remaining codes
   */
  validateBackupCode(
    codes: string[],
    inputCode: string
  ): { valid: boolean; remainingCodes: string[] } {
    // Normalize the input code
    const normalizedInput = inputCode.toUpperCase().replace(/[^A-Z0-9]/g, '')

    // Find and remove the matching code
    const index = codes.findIndex((code) => {
      const normalizedCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
      return normalizedCode === normalizedInput
    })

    if (index === -1) {
      return { valid: false, remainingCodes: codes }
    }

    // Remove the used code
    const remainingCodes = [...codes.slice(0, index), ...codes.slice(index + 1)]

    return { valid: true, remainingCodes }
  }
}

/**
 * Validate TOTP token format
 */
export function validateTotpToken(token: string): Result<string, ValidationError> {
  if (!token || typeof token !== 'string') {
    return Result.fail(new ValidationError('TOTP token is required', 'totpToken'))
  }

  const cleaned = token.replace(/\s/g, '')

  if (!/^\d{6}$/.test(cleaned)) {
    return Result.fail(new ValidationError('TOTP token must be 6 digits', 'totpToken'))
  }

  return Result.ok(cleaned)
}

/**
 * Validate backup code format
 */
export function validateBackupCode(code: string): Result<string, ValidationError> {
  if (!code || typeof code !== 'string') {
    return Result.fail(new ValidationError('Backup code is required', 'backupCode'))
  }

  const cleaned = code.toUpperCase().replace(/[^A-Z0-9]/g, '')

  if (cleaned.length !== BACKUP_CODE_LENGTH) {
    return Result.fail(
      new ValidationError(
        `Backup code must be ${BACKUP_CODE_LENGTH} characters`,
        'backupCode'
      )
    )
  }

  return Result.ok(cleaned)
}

/**
 * Create a TOTP service instance
 */
export function createTotpService(issuer: string = TOTP_ISSUER): TotpService {
  return new TotpService(issuer)
}
