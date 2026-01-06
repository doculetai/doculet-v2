/**
 * Password Hasher Service
 *
 * Handles secure password hashing and verification.
 * Uses PBKDF2 with SHA-256 for web compatibility (Argon2 requires native bindings).
 */

import { Result } from '@/domain/shared/types'
import { ValidationError } from '@/domain/shared/errors'

const HASH_ITERATIONS = 100000
const HASH_KEY_LENGTH = 64
const SALT_LENGTH = 32
const HASH_ALGORITHM = 'SHA-256'

/**
 * Password hasher interface
 */
export interface IPasswordHasher {
  hash(password: string): Promise<string>
  verify(password: string, hashedPassword: string): Promise<boolean>
  needsRehash(hashedPassword: string): boolean
}

/**
 * Password hasher implementation using PBKDF2
 */
export class PasswordHasher implements IPasswordHasher {
  private readonly iterations: number
  private readonly keyLength: number

  constructor(iterations: number = HASH_ITERATIONS, keyLength: number = HASH_KEY_LENGTH) {
    this.iterations = iterations
    this.keyLength = keyLength
  }

  /**
   * Hash a password
   */
  async hash(password: string): Promise<string> {
    // Generate salt
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH))

    // Derive key using PBKDF2
    const encoder = new TextEncoder()
    const passwordKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    )

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations: this.iterations,
        hash: HASH_ALGORITHM,
      },
      passwordKey,
      this.keyLength * 8
    )

    // Combine salt and hash
    const hashArray = new Uint8Array(derivedBits)

    // Encode to base64 with metadata
    const saltBase64 = this.arrayToBase64(salt)
    const hashBase64 = this.arrayToBase64(hashArray)

    // Format: $pbkdf2-sha256$iterations$salt$hash
    return `$pbkdf2-sha256$${this.iterations}$${saltBase64}$${hashBase64}`
  }

  /**
   * Verify a password against a hash
   */
  async verify(password: string, hashedPassword: string): Promise<boolean> {
    try {
      // Parse the hash format
      const parts = hashedPassword.split('$')
      if (parts.length !== 5 || parts[1] !== 'pbkdf2-sha256') {
        return false
      }

      const iterationsStr = parts[2]
      const saltStr = parts[3]
      const hashStr = parts[4]
      if (iterationsStr === undefined || saltStr === undefined || hashStr === undefined) {
        return false
      }

      const iterations = parseInt(iterationsStr, 10)
      const salt = this.base64ToArray(saltStr)
      const storedHash = this.base64ToArray(hashStr)

      // Derive key with same parameters
      const encoder = new TextEncoder()
      const passwordKey = await crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
      )

      const derivedBits = await crypto.subtle.deriveBits(
        {
          name: 'PBKDF2',
          salt: salt.buffer as ArrayBuffer,
          iterations,
          hash: HASH_ALGORITHM,
        },
        passwordKey,
        storedHash.length * 8
      )

      // Constant-time comparison
      const computedHash = new Uint8Array(derivedBits)
      return this.constantTimeCompare(computedHash, storedHash)
    } catch (error) {
      console.error('[PasswordHasher] verify error:', error)
      return false
    }
  }

  /**
   * Check if a hash needs to be rehashed with current parameters
   */
  needsRehash(hashedPassword: string): boolean {
    try {
      const parts = hashedPassword.split('$')
      if (parts.length !== 5 || parts[1] !== 'pbkdf2-sha256') {
        return true
      }

      const iterationsStr = parts[2]
      if (iterationsStr === undefined) {
        return true
      }

      const iterations = parseInt(iterationsStr, 10)
      return iterations < this.iterations
    } catch {
      return true
    }
  }

  /**
   * Convert Uint8Array to base64 string
   */
  private arrayToBase64(array: Uint8Array): string {
    const binary = String.fromCharCode(...array)
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
  }

  /**
   * Convert base64 string to Uint8Array
   */
  private base64ToArray(base64: string): Uint8Array {
    const normalized = base64.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
    const binary = atob(padded)
    const array = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i)
    }
    return array
  }

  /**
   * Constant-time comparison to prevent timing attacks
   */
  private constantTimeCompare(a: Uint8Array, b: Uint8Array): boolean {
    if (a.length !== b.length) {
      return false
    }

    let result = 0
    for (let i = 0; i < a.length; i++) {
      const aVal = a[i]
      const bVal = b[i]
      if (aVal === undefined || bVal === undefined) {
        return false
      }
      result |= aVal ^ bVal
    }
    return result === 0
  }
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(password: string): Result<void, ValidationError> {
  if (!password || password.length < 8) {
    return Result.fail(
      new ValidationError('Password must be at least 8 characters', 'password')
    )
  }

  if (password.length > 128) {
    return Result.fail(
      new ValidationError('Password must not exceed 128 characters', 'password')
    )
  }

  if (!/[A-Z]/.test(password)) {
    return Result.fail(
      new ValidationError('Password must contain at least one uppercase letter', 'password')
    )
  }

  if (!/[a-z]/.test(password)) {
    return Result.fail(
      new ValidationError('Password must contain at least one lowercase letter', 'password')
    )
  }

  if (!/\d/.test(password)) {
    return Result.fail(
      new ValidationError('Password must contain at least one number', 'password')
    )
  }

  return Result.ok(undefined)
}

/**
 * Create a password hasher instance
 */
export function createPasswordHasher(
  iterations?: number,
  keyLength?: number
): PasswordHasher {
  return new PasswordHasher(iterations, keyLength)
}
