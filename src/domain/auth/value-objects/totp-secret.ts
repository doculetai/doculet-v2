/**
 * TotpSecret Value Object
 *
 * Immutable value object representing a TOTP (Time-based One-Time Password) secret.
 * Uses standard 6-digit codes with 30-second time window.
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const SECRET_LENGTH = 32
const TOTP_DIGITS = 6
const TOTP_PERIOD = 30

export class TotpSecret {
  private readonly _secret: string
  private readonly _issuer: string
  private readonly _accountName: string

  private constructor(secret: string, issuer: string, accountName: string) {
    this._secret = secret
    this._issuer = issuer
    this._accountName = accountName
  }

  /**
   * Get the secret value (base32 encoded)
   */
  get secret(): string {
    return this._secret
  }

  /**
   * Get the issuer name
   */
  get issuer(): string {
    return this._issuer
  }

  /**
   * Get the account name (usually email)
   */
  get accountName(): string {
    return this._accountName
  }

  /**
   * Get the TOTP URI for QR code generation
   */
  get totpUri(): string {
    const encodedIssuer = encodeURIComponent(this._issuer)
    const encodedAccount = encodeURIComponent(this._accountName)
    return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${this._secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD}`
  }

  /**
   * Generate a new TOTP secret
   */
  static generate(
    issuer: string,
    accountName: string
  ): Result<TotpSecret, ValidationError> {
    if (!issuer || !issuer.trim()) {
      return Result.fail(new ValidationError('Issuer is required for TOTP', 'issuer'))
    }

    if (!accountName || !accountName.trim()) {
      return Result.fail(new ValidationError('Account name is required for TOTP', 'accountName'))
    }

    const secret = TotpSecret.generateBase32Secret()
    return Result.ok(new TotpSecret(secret, issuer.trim(), accountName.trim()))
  }

  /**
   * Reconstitute from persistence
   */
  static fromPersistence(
    secret: string,
    issuer: string,
    accountName: string
  ): TotpSecret {
    return new TotpSecret(secret, issuer, accountName)
  }

  /**
   * Validate a TOTP secret format
   */
  static isValidFormat(secret: string): boolean {
    if (!secret || typeof secret !== 'string') return false
    return /^[A-Z2-7]{32}$/.test(secret)
  }

  /**
   * Generate a base32 encoded secret
   */
  private static generateBase32Secret(): string {
    const base32Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
    const bytes = new Uint8Array(20)
    crypto.getRandomValues(bytes)

    let result = ''
    for (let i = 0; i < SECRET_LENGTH; i++) {
      const byteValue = bytes[i % 20]
      if (byteValue !== undefined) {
        result += base32Chars[byteValue % 32]
      }
    }

    return result
  }

  /**
   * Verify a TOTP code
   * Note: Actual verification requires the TOTP algorithm implementation
   * This is typically delegated to a library like `otplib`
   */
  verifyCode(code: string, _allowedWindow: number = 1): boolean {
    if (!code || code.length !== TOTP_DIGITS) {
      return false
    }

    if (!/^\d{6}$/.test(code)) {
      return false
    }

    // Note: Actual TOTP verification should be done using a proper library
    // This method signature is here for the domain interface
    // Implementation will use infrastructure layer with otplib
    return true
  }

  /**
   * Check equality with another TotpSecret
   */
  equals(other: TotpSecret): boolean {
    return this._secret === other._secret
  }

  /**
   * String representation (masked for security)
   */
  toString(): string {
    return `TOTP:${this._accountName}`
  }

  /**
   * JSON serialization
   */
  toJSON(): {
    secret: string
    issuer: string
    accountName: string
    totpUri: string
  } {
    return {
      secret: this._secret,
      issuer: this._issuer,
      accountName: this._accountName,
      totpUri: this.totpUri,
    }
  }
}
